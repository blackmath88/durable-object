import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const HOST = '127.0.0.1';
const xml = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const etagFor = (bytes) => '"' + createHash('md5').update(bytes).digest('hex') + '"';
const bytesOrder = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
const record = (key, bytes) => {
  if (bytes && (/\/leader\.json$/.test(key) || /\/nodes\/[^/]+\.json$/.test(key))) {
    return bytes.toString('utf8');
  }
  return undefined;
};

// A deliberately small in-memory S3 subset. The Map is shared by every endpoint.
// Fully read the request body before entering the synchronous check-and-set.
export async function startBucket({ onEvent = console.log, port = 0 } = {}) {
  const objects = new Map();
  const server = createServer();
  let sequence = 0;
  let storeSequence = 0;
  server.on('request', async (req, res) => {
    const requestId = ++sequence;
    const method = req.method;
    const startedUnixMs = Date.now();
    const condition = {
      ifMatch: req.headers['if-match'] ?? null,
      ifNoneMatch: req.headers['if-none-match'] ?? null,
    };
    let key = '', via = null, query = {}, detail = {}, sent;
    function send(status, body = '', headers = {}) {
      const date = new Date().toUTCString();
      sent = { status, date, etag: headers.etag ?? null };
      res.writeHead(status, { date, 'content-length': Buffer.byteLength(body), ...headers });
      res.end(method === 'HEAD' ? undefined : body);
    }
    function error(status, code) {
      send(status, '<Error><Code>' + code + '</Code></Error>', { 'content-type': 'application/xml' });
    }
    const emit = (delivery) => onEvent({
      requestId, startedUnixMs, method, via, key, query, condition,
      status: sent?.status ?? null, date: sent?.date ?? null,
      etag: sent?.etag ?? null, delivery, ...detail,
    });
    res.once('finish', () => emit('finish'));
    res.once('close', () => { if (!res.writableFinished) emit('closed'); });
    try {
      const url = new URL(req.url, 'http://' + HOST);
      query = Object.fromEntries(url.searchParams);
      const [, alias, bucket, suffix = ''] =
        url.pathname.match(/^\/(?:via\/([a-z])\/)?([^/]+)(?:\/(.*))?$/) ?? [];
      via = alias ?? null;
      key = decodeURIComponent(suffix);
      if (bucket !== 'lab') return error(404, 'NoSuchBucket');
      if (method === 'GET' && !key && query['list-type'] === '2') {
        const prefix = query.prefix ?? '';
        const token = query['continuation-token'];
        const after = token ? Buffer.from(token, 'base64url').toString() : query['start-after'];
        const limit = Number(query['max-keys'] ?? 1000);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) {
          return error(400, 'InvalidArgument');
        }
        // With a delimiter, keys below it roll up into one common prefix, as in S3.
        const rolled = (k) => {
          const cut = query.delimiter ? k.indexOf(query.delimiter, prefix.length) : -1;
          return cut < 0 ? k : k.slice(0, cut + query.delimiter.length);
        };
        const keys = [...new Set([...objects.keys()].filter((k) => k.startsWith(prefix)).map(rolled))]
          .filter((k) => after === undefined || bytesOrder(k, after) > 0).sort(bytesOrder);
        const page = keys.slice(0, limit);
        const truncated = page.length < keys.length;
        const nextToken = truncated ? Buffer.from(page.at(-1)).toString('base64url') : undefined;
        detail = { listedKeys: page, storeSeq: ++storeSequence };
        const contents = page.map((k) => {
          const o = objects.get(k);
          if (rolled(k + '\0') === k) return '<CommonPrefixes><Prefix>' + xml(k) + '</Prefix></CommonPrefixes>';
          return '<Contents><Key>' + xml(k) + '</Key><LastModified>' + o.modified +
            '</LastModified><ETag>' + xml(o.etag) + '</ETag><Size>' + o.body.length +
            '</Size><StorageClass>STANDARD</StorageClass></Contents>';
        }).join('');
        return send(200, '<?xml version="1.0" encoding="UTF-8"?>' +
          '<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">' +
          '<Name>lab</Name><Prefix>' + xml(prefix) + '</Prefix><KeyCount>' + page.length +
          '</KeyCount><MaxKeys>' + limit + '</MaxKeys><IsTruncated>' + truncated +
          '</IsTruncated>' + (nextToken ? '<NextContinuationToken>' + nextToken +
          '</NextContinuationToken>' : '') + contents + '</ListBucketResult>',
          { 'content-type': 'application/xml' });
      }
      if (Object.keys(query).length || !key) return error(501, 'NotImplemented');
      if (method === 'PUT') {
        const chunks = [];
        let length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 32 * 1024 * 1024) return error(413, 'EntityTooLarge');
          chunks.push(chunk);
        }
        const body = Buffer.concat(chunks);
        const previous = objects.get(key);
        detail = { bytes: body.length, requestRecord: record(key, body), storeSeq: ++storeSequence };
        if ((condition.ifMatch && (!previous || !matches(condition.ifMatch, previous.etag))) ||
            (condition.ifNoneMatch && previous && matches(condition.ifNoneMatch, previous.etag))) {
          return error(412, 'PreconditionFailed');
        }
        const etag = etagFor(body);
        objects.set(key, { body, etag, modified: new Date().toISOString() });
        detail.appliedUnixMs = Date.now();
        return send(200, '', { etag });
      }
      if (method === 'GET' || method === 'HEAD') {
        const storeSeq = ++storeSequence;
        detail = { storeSeq };
        const o = objects.get(key);
        if (!o) return error(404, 'NoSuchKey');
        const headers = { etag: o.etag, 'last-modified': new Date(o.modified).toUTCString(),
          'content-type': 'application/octet-stream' };
        if (condition.ifMatch && !matches(condition.ifMatch, o.etag)) return error(412, 'PreconditionFailed');
        if (condition.ifNoneMatch && matches(condition.ifNoneMatch, o.etag)) return send(304, '', headers);
        const range = req.headers.range;
        if (!range) {
          detail = { storeSeq, bytes: o.body.length,
            responseRecord: method === 'GET' ? record(key, o.body) : undefined };
          return send(200, o.body, headers);
        }
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        const start = match?.[1] ? Number(match[1]) : Math.max(0, o.body.length - Number(match?.[2]));
        const end = match?.[1] && match[2] ? Math.min(Number(match[2]), o.body.length - 1) : o.body.length - 1;
        if (!match || (!match[1] && !match[2]) || !(start <= end)) return error(416, 'InvalidRange');
        detail = { storeSeq, range, bytes: end - start + 1 };
        return send(206, o.body.subarray(start, end + 1),
          { ...headers, 'content-range': 'bytes ' + start + '-' + end + '/' + o.body.length });
      }
      if (method === 'DELETE') {
        detail = { storeSeq: ++storeSequence };
        const previous = objects.get(key);
        if (condition.ifMatch && (!previous || !matches(condition.ifMatch, previous.etag))) {
          return error(412, 'PreconditionFailed');
        }
        objects.delete(key);
        return send(204);
      }
      return error(501, 'NotImplemented');
    } catch (e) {
      detail = { error: e.message };
      if (!res.headersSent && !res.destroyed) error(400, 'InvalidRequest');
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, resolve);
  });
  return {
    url: 'http://' + HOST + ':' + server.address().port,
    close: () => new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    }),
  };
}

function matches(condition, etag) {
  return condition.split(',').some((tag) => tag.trim() === '*' || tag.trim() === etag);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bucket = await startBucket({ port: Number(process.argv[2] ?? 0),
    onEvent: (entry) => console.log(JSON.stringify({ unixMs: Date.now(), ...entry })) });
  console.log(bucket.url);
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => bucket.close());
}
