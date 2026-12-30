// The disappearing machine — self-contained ES module without dependencies.
// Usage: import { mount } from './machine.js';
// const ctrl = mount(host, { reducedMotion, onStatus });
// ctrl -> { play(), pause(), showFinal(), destroy(), getState() }

const RECORDINGS = {
  crash: {"schema":1,"kind":"recorded","experiment":"crash","recordedAt":"2026-12-30T11:16:10.548Z","platform":{"os":"darwin","arch":"arm64","kernel":"27.2.0","node":"v25.8.2"},"workerd":{"package":"1.20261227.1","version":"workerd 2026-12-27\nv8 16.1.169.4"},"setting":"Three workerd processes and a test object store on one computer. Not three machines.","leader":{"before":{"node":"b","epoch":1},"after":{"node":"c","epoch":2}},"leaseExpiresMs":19863,"signalToFirstAnswerMs":20016,"moments":[{"tMs":1,"kind":"ask","what":"add","name":"alice","node":"b","events":[62]},{"tMs":3,"kind":"leads","node":"b","epoch":1,"events":[64]},{"tMs":5,"kind":"savesCommit","node":"b","bytes":407,"events":[65]},{"tMs":5,"kind":"checksLeader","node":"b","events":[66]},{"tMs":6,"kind":"answer","what":"add","node":"b","count":1,"events":[62,68]},{"tMs":6,"kind":"ask","what":"add","name":"alice","node":"a","events":[69]},{"tMs":7,"kind":"checksLeader","node":"a","events":[70]},{"tMs":9,"kind":"savesCommit","node":"b","bytes":125,"events":[72]},{"tMs":9,"kind":"checksLeader","node":"b","events":[73]},{"tMs":10,"kind":"answer","what":"add","node":"a","count":2,"events":[69,75]},{"tMs":10,"kind":"ask","what":"add","name":"alice","node":"c","events":[76]},{"tMs":11,"kind":"checksLeader","node":"c","events":[77]},{"tMs":13,"kind":"savesCommit","node":"b","bytes":125,"events":[78]},{"tMs":13,"kind":"checksLeader","node":"b","events":[79]},{"tMs":13,"kind":"answer","what":"add","node":"c","count":3,"events":[76,81]},{"tMs":14,"kind":"signal","node":"b","signal":"SIGKILL","events":[82]},{"tMs":14,"kind":"ask","what":"read","name":"alice","node":"a","events":[83]},{"tMs":15,"kind":"exit","node":"b","code":null,"signal":"SIGKILL","events":[84]},{"tMs":16,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[83,86]},{"tMs":169,"kind":"ask","what":"read","name":"alice","node":"c","events":[87]},{"tMs":176,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[87,88]},{"tMs":327,"kind":"ask","what":"read","name":"alice","node":"a","events":[90]},{"tMs":330,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[90,92]},{"tMs":482,"kind":"ask","what":"read","name":"alice","node":"c","events":[93]},{"tMs":485,"kind":"checksLeader","node":"c","events":[94]},{"tMs":488,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[93,97]},{"tMs":640,"kind":"ask","what":"read","name":"alice","node":"a","events":[98]},{"tMs":642,"kind":"checksLeader","node":"a","events":[99]},{"tMs":646,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[98,102]},{"tMs":798,"kind":"ask","what":"read","name":"alice","node":"c","events":[103]},{"tMs":800,"kind":"checksLeader","node":"c","events":[104]},{"tMs":802,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[103,107]},{"tMs":954,"kind":"ask","what":"read","name":"alice","node":"a","events":[108]},{"tMs":956,"kind":"checksLeader","node":"a","events":[109]},{"tMs":960,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[108,112]},{"tMs":1112,"kind":"ask","what":"read","name":"alice","node":"c","events":[113]},{"tMs":1114,"kind":"checksLeader","node":"c","events":[114]},{"tMs":1116,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[113,117]},{"tMs":1269,"kind":"ask","what":"read","name":"alice","node":"a","events":[118]},{"tMs":1273,"kind":"checksLeader","node":"a","events":[119]},{"tMs":1276,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[118,121]},{"tMs":1429,"kind":"ask","what":"read","name":"alice","node":"c","events":[123]},{"tMs":1432,"kind":"checksLeader","node":"c","events":[124]},{"tMs":1435,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[123,126]},{"tMs":1588,"kind":"ask","what":"read","name":"alice","node":"a","events":[128]},{"tMs":1590,"kind":"checksLeader","node":"a","events":[129]},{"tMs":1593,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[128,132]},{"tMs":1745,"kind":"ask","what":"read","name":"alice","node":"c","events":[133]},{"tMs":1749,"kind":"checksLeader","node":"c","events":[134]},{"tMs":1753,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[133,137]},{"tMs":1905,"kind":"ask","what":"read","name":"alice","node":"a","events":[138]},{"tMs":1908,"kind":"checksLeader","node":"a","events":[139]},{"tMs":1912,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[138,142]},{"tMs":2064,"kind":"ask","what":"read","name":"alice","node":"c","events":[143]},{"tMs":2066,"kind":"checksLeader","node":"c","events":[144]},{"tMs":2068,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[143,147]},{"tMs":2221,"kind":"ask","what":"read","name":"alice","node":"a","events":[148]},{"tMs":2223,"kind":"checksLeader","node":"a","events":[149]},{"tMs":2226,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[148,152]},{"tMs":2378,"kind":"ask","what":"read","name":"alice","node":"c","events":[153]},{"tMs":2380,"kind":"checksLeader","node":"c","events":[154]},{"tMs":2383,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[153,156]},{"tMs":2535,"kind":"ask","what":"read","name":"alice","node":"a","events":[158]},{"tMs":2537,"kind":"checksLeader","node":"a","events":[159]},{"tMs":2541,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[158,162]},{"tMs":2693,"kind":"ask","what":"read","name":"alice","node":"c","events":[163]},{"tMs":2695,"kind":"checksLeader","node":"c","events":[164]},{"tMs":2698,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[163,167]},{"tMs":2850,"kind":"ask","what":"read","name":"alice","node":"a","events":[173]},{"tMs":2853,"kind":"checksLeader","node":"a","events":[174]},{"tMs":2856,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[173,177]},{"tMs":3008,"kind":"ask","what":"read","name":"alice","node":"c","events":[183]},{"tMs":3009,"kind":"checksLeader","node":"c","events":[184]},{"tMs":3011,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[183,187]},{"tMs":3163,"kind":"ask","what":"read","name":"alice","node":"a","events":[188]},{"tMs":3164,"kind":"checksLeader","node":"a","events":[189]},{"tMs":3165,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[188,192]},{"tMs":3318,"kind":"ask","what":"read","name":"alice","node":"c","events":[193]},{"tMs":3321,"kind":"checksLeader","node":"c","events":[194]},{"tMs":3324,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[193,196]},{"tMs":3476,"kind":"ask","what":"read","name":"alice","node":"a","events":[198]},{"tMs":3478,"kind":"checksLeader","node":"a","events":[199]},{"tMs":3480,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[198,202]},{"tMs":3632,"kind":"ask","what":"read","name":"alice","node":"c","events":[203]},{"tMs":3633,"kind":"checksLeader","node":"c","events":[204]},{"tMs":3634,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[203,207]},{"tMs":3787,"kind":"ask","what":"read","name":"alice","node":"a","events":[208]},{"tMs":3788,"kind":"checksLeader","node":"a","events":[209]},{"tMs":3791,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[208,212]},{"tMs":3943,"kind":"ask","what":"read","name":"alice","node":"c","events":[213]},{"tMs":3944,"kind":"checksLeader","node":"c","events":[214]},{"tMs":3947,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[213,217]},{"tMs":4099,"kind":"ask","what":"read","name":"alice","node":"a","events":[218]},{"tMs":4101,"kind":"checksLeader","node":"a","events":[219]},{"tMs":4102,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[218,222]},{"tMs":4254,"kind":"ask","what":"read","name":"alice","node":"c","events":[223]},{"tMs":4256,"kind":"checksLeader","node":"c","events":[224]},{"tMs":4259,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[223,227]},{"tMs":4410,"kind":"ask","what":"read","name":"alice","node":"a","events":[228]},{"tMs":4412,"kind":"checksLeader","node":"a","events":[229]},{"tMs":4416,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[228,232]},{"tMs":4567,"kind":"ask","what":"read","name":"alice","node":"c","events":[233]},{"tMs":4569,"kind":"checksLeader","node":"c","events":[234]},{"tMs":4571,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[233,236]},{"tMs":4723,"kind":"ask","what":"read","name":"alice","node":"a","events":[238]},{"tMs":4727,"kind":"checksLeader","node":"a","events":[239]},{"tMs":4730,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[238,242]},{"tMs":4883,"kind":"ask","what":"read","name":"alice","node":"c","events":[244]},{"tMs":4884,"kind":"checksLeader","node":"c","events":[245]},{"tMs":4885,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[244,248]},{"tMs":5036,"kind":"ask","what":"read","name":"alice","node":"a","events":[250]},{"tMs":5037,"kind":"checksLeader","node":"a","events":[251]},{"tMs":5039,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[250,254]},{"tMs":5191,"kind":"ask","what":"read","name":"alice","node":"c","events":[255]},{"tMs":5195,"kind":"checksLeader","node":"c","events":[256]},{"tMs":5199,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[255,259]},{"tMs":5350,"kind":"ask","what":"read","name":"alice","node":"a","events":[260]},{"tMs":5351,"kind":"checksLeader","node":"a","events":[261]},{"tMs":5353,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[260,264]},{"tMs":5506,"kind":"ask","what":"read","name":"alice","node":"c","events":[265]},{"tMs":5508,"kind":"checksLeader","node":"c","events":[266]},{"tMs":5510,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[265,269]},{"tMs":5661,"kind":"ask","what":"read","name":"alice","node":"a","events":[270]},{"tMs":5664,"kind":"checksLeader","node":"a","events":[271]},{"tMs":5667,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[270,274]},{"tMs":5819,"kind":"ask","what":"read","name":"alice","node":"c","events":[280]},{"tMs":5821,"kind":"checksLeader","node":"c","events":[281]},{"tMs":5824,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[280,284]},{"tMs":5976,"kind":"ask","what":"read","name":"alice","node":"a","events":[290]},{"tMs":5978,"kind":"checksLeader","node":"a","events":[291]},{"tMs":5982,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[290,294]},{"tMs":6134,"kind":"ask","what":"read","name":"alice","node":"c","events":[295]},{"tMs":6136,"kind":"checksLeader","node":"c","events":[296]},{"tMs":6139,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[295,298]},{"tMs":6291,"kind":"ask","what":"read","name":"alice","node":"a","events":[300]},{"tMs":6295,"kind":"checksLeader","node":"a","events":[301]},{"tMs":6298,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[300,304]},{"tMs":6450,"kind":"ask","what":"read","name":"alice","node":"c","events":[305]},{"tMs":6454,"kind":"checksLeader","node":"c","events":[306]},{"tMs":6457,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[305,308]},{"tMs":6610,"kind":"ask","what":"read","name":"alice","node":"a","events":[310]},{"tMs":6614,"kind":"checksLeader","node":"a","events":[311]},{"tMs":6617,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[310,314]},{"tMs":6770,"kind":"ask","what":"read","name":"alice","node":"c","events":[315]},{"tMs":6773,"kind":"checksLeader","node":"c","events":[316]},{"tMs":6777,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[315,318]},{"tMs":6929,"kind":"ask","what":"read","name":"alice","node":"a","events":[320]},{"tMs":6933,"kind":"checksLeader","node":"a","events":[321]},{"tMs":6936,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[320,323]},{"tMs":7089,"kind":"ask","what":"read","name":"alice","node":"c","events":[325]},{"tMs":7092,"kind":"checksLeader","node":"c","events":[326]},{"tMs":7096,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[325,329]},{"tMs":7248,"kind":"ask","what":"read","name":"alice","node":"a","events":[330]},{"tMs":7252,"kind":"checksLeader","node":"a","events":[331]},{"tMs":7255,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[330,334]},{"tMs":7408,"kind":"ask","what":"read","name":"alice","node":"c","events":[335]},{"tMs":7410,"kind":"checksLeader","node":"c","events":[336]},{"tMs":7412,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[335,339]},{"tMs":7565,"kind":"ask","what":"read","name":"alice","node":"a","events":[340]},{"tMs":7567,"kind":"checksLeader","node":"a","events":[341]},{"tMs":7570,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[340,344]},{"tMs":7721,"kind":"ask","what":"read","name":"alice","node":"c","events":[345]},{"tMs":7722,"kind":"checksLeader","node":"c","events":[346]},{"tMs":7723,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[345,349]},{"tMs":7876,"kind":"ask","what":"read","name":"alice","node":"a","events":[350]},{"tMs":7878,"kind":"checksLeader","node":"a","events":[351]},{"tMs":7881,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[350,354]},{"tMs":8033,"kind":"ask","what":"read","name":"alice","node":"c","events":[355]},{"tMs":8035,"kind":"checksLeader","node":"c","events":[356]},{"tMs":8038,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[355,359]},{"tMs":8190,"kind":"ask","what":"read","name":"alice","node":"a","events":[360]},{"tMs":8194,"kind":"checksLeader","node":"a","events":[361]},{"tMs":8198,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[360,363]},{"tMs":8350,"kind":"ask","what":"read","name":"alice","node":"c","events":[365]},{"tMs":8354,"kind":"checksLeader","node":"c","events":[366]},{"tMs":8357,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[365,368]},{"tMs":8509,"kind":"ask","what":"read","name":"alice","node":"a","events":[370]},{"tMs":8513,"kind":"checksLeader","node":"a","events":[371]},{"tMs":8517,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[370,373]},{"tMs":8670,"kind":"ask","what":"read","name":"alice","node":"c","events":[375]},{"tMs":8674,"kind":"checksLeader","node":"c","events":[376]},{"tMs":8677,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[375,378]},{"tMs":8827,"kind":"ask","what":"read","name":"alice","node":"a","events":[385]},{"tMs":8830,"kind":"checksLeader","node":"a","events":[386]},{"tMs":8833,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[385,389]},{"tMs":8984,"kind":"ask","what":"read","name":"alice","node":"c","events":[395]},{"tMs":8986,"kind":"checksLeader","node":"c","events":[396]},{"tMs":8989,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[395,398]},{"tMs":9141,"kind":"ask","what":"read","name":"alice","node":"a","events":[400]},{"tMs":9143,"kind":"checksLeader","node":"a","events":[401]},{"tMs":9147,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[400,403]},{"tMs":9298,"kind":"ask","what":"read","name":"alice","node":"c","events":[405]},{"tMs":9299,"kind":"checksLeader","node":"c","events":[406]},{"tMs":9300,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[405,409]},{"tMs":9452,"kind":"ask","what":"read","name":"alice","node":"a","events":[410]},{"tMs":9454,"kind":"checksLeader","node":"a","events":[411]},{"tMs":9457,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[410,413]},{"tMs":9608,"kind":"ask","what":"read","name":"alice","node":"c","events":[415]},{"tMs":9610,"kind":"checksLeader","node":"c","events":[416]},{"tMs":9612,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[415,418]},{"tMs":9763,"kind":"ask","what":"read","name":"alice","node":"a","events":[420]},{"tMs":9765,"kind":"checksLeader","node":"a","events":[421]},{"tMs":9768,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[420,423]},{"tMs":9919,"kind":"ask","what":"read","name":"alice","node":"c","events":[425]},{"tMs":9921,"kind":"checksLeader","node":"c","events":[426]},{"tMs":9923,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[425,429]},{"tMs":10076,"kind":"ask","what":"read","name":"alice","node":"a","events":[430]},{"tMs":10079,"kind":"checksLeader","node":"a","events":[431]},{"tMs":10082,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[430,434]},{"tMs":10234,"kind":"ask","what":"read","name":"alice","node":"c","events":[435]},{"tMs":10237,"kind":"checksLeader","node":"c","events":[436]},{"tMs":10240,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[435,439]},{"tMs":10392,"kind":"ask","what":"read","name":"alice","node":"a","events":[440]},{"tMs":10395,"kind":"checksLeader","node":"a","events":[441]},{"tMs":10399,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[440,444]},{"tMs":10551,"kind":"ask","what":"read","name":"alice","node":"c","events":[445]},{"tMs":10554,"kind":"checksLeader","node":"c","events":[446]},{"tMs":10557,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[445,448]},{"tMs":10709,"kind":"ask","what":"read","name":"alice","node":"a","events":[450]},{"tMs":10712,"kind":"checksLeader","node":"a","events":[451]},{"tMs":10716,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[450,454]},{"tMs":10866,"kind":"ask","what":"read","name":"alice","node":"c","events":[455]},{"tMs":10868,"kind":"checksLeader","node":"c","events":[456]},{"tMs":10871,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[455,459]},{"tMs":11022,"kind":"ask","what":"read","name":"alice","node":"a","events":[460]},{"tMs":11024,"kind":"checksLeader","node":"a","events":[461]},{"tMs":11027,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[460,464]},{"tMs":11180,"kind":"ask","what":"read","name":"alice","node":"c","events":[465]},{"tMs":11182,"kind":"checksLeader","node":"c","events":[466]},{"tMs":11185,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[465,469]},{"tMs":11336,"kind":"ask","what":"read","name":"alice","node":"a","events":[470]},{"tMs":11338,"kind":"checksLeader","node":"a","events":[471]},{"tMs":11341,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[470,474]},{"tMs":11493,"kind":"ask","what":"read","name":"alice","node":"c","events":[475]},{"tMs":11496,"kind":"checksLeader","node":"c","events":[476]},{"tMs":11500,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[475,479]},{"tMs":11650,"kind":"ask","what":"read","name":"alice","node":"a","events":[480]},{"tMs":11653,"kind":"checksLeader","node":"a","events":[481]},{"tMs":11656,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[480,484]},{"tMs":11809,"kind":"ask","what":"read","name":"alice","node":"c","events":[490]},{"tMs":11812,"kind":"checksLeader","node":"c","events":[491]},{"tMs":11816,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[490,494]},{"tMs":11965,"kind":"ask","what":"read","name":"alice","node":"a","events":[497]},{"tMs":11968,"kind":"checksLeader","node":"a","events":[501]},{"tMs":11971,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[497,504]},{"tMs":12123,"kind":"ask","what":"read","name":"alice","node":"c","events":[505]},{"tMs":12127,"kind":"checksLeader","node":"c","events":[506]},{"tMs":12130,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[505,508]},{"tMs":12283,"kind":"ask","what":"read","name":"alice","node":"a","events":[510]},{"tMs":12286,"kind":"checksLeader","node":"a","events":[511]},{"tMs":12289,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[510,514]},{"tMs":12442,"kind":"ask","what":"read","name":"alice","node":"c","events":[515]},{"tMs":12445,"kind":"checksLeader","node":"c","events":[516]},{"tMs":12449,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[515,519]},{"tMs":12601,"kind":"ask","what":"read","name":"alice","node":"a","events":[520]},{"tMs":12603,"kind":"checksLeader","node":"a","events":[521]},{"tMs":12606,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[520,524]},{"tMs":12758,"kind":"ask","what":"read","name":"alice","node":"c","events":[525]},{"tMs":12761,"kind":"checksLeader","node":"c","events":[526]},{"tMs":12764,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[525,528]},{"tMs":12914,"kind":"ask","what":"read","name":"alice","node":"a","events":[530]},{"tMs":12916,"kind":"checksLeader","node":"a","events":[531]},{"tMs":12919,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[530,533]},{"tMs":13071,"kind":"ask","what":"read","name":"alice","node":"c","events":[535]},{"tMs":13073,"kind":"checksLeader","node":"c","events":[536]},{"tMs":13077,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[535,538]},{"tMs":13229,"kind":"ask","what":"read","name":"alice","node":"a","events":[540]},{"tMs":13232,"kind":"checksLeader","node":"a","events":[541]},{"tMs":13235,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[540,544]},{"tMs":13388,"kind":"ask","what":"read","name":"alice","node":"c","events":[545]},{"tMs":13391,"kind":"checksLeader","node":"c","events":[546]},{"tMs":13395,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[545,548]},{"tMs":13547,"kind":"ask","what":"read","name":"alice","node":"a","events":[550]},{"tMs":13551,"kind":"checksLeader","node":"a","events":[551]},{"tMs":13554,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[550,553]},{"tMs":13706,"kind":"ask","what":"read","name":"alice","node":"c","events":[555]},{"tMs":13708,"kind":"checksLeader","node":"c","events":[556]},{"tMs":13711,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[555,559]},{"tMs":13863,"kind":"ask","what":"read","name":"alice","node":"a","events":[560]},{"tMs":13866,"kind":"checksLeader","node":"a","events":[561]},{"tMs":13869,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[560,563]},{"tMs":14020,"kind":"ask","what":"read","name":"alice","node":"c","events":[565]},{"tMs":14023,"kind":"checksLeader","node":"c","events":[566]},{"tMs":14027,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[565,568]},{"tMs":14179,"kind":"ask","what":"read","name":"alice","node":"a","events":[570]},{"tMs":14181,"kind":"checksLeader","node":"a","events":[571]},{"tMs":14184,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[570,573]},{"tMs":14335,"kind":"ask","what":"read","name":"alice","node":"c","events":[575]},{"tMs":14337,"kind":"checksLeader","node":"c","events":[576]},{"tMs":14340,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[575,578]},{"tMs":14492,"kind":"ask","what":"read","name":"alice","node":"a","events":[580]},{"tMs":14494,"kind":"checksLeader","node":"a","events":[581]},{"tMs":14497,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[580,583]},{"tMs":14650,"kind":"ask","what":"read","name":"alice","node":"c","events":[585]},{"tMs":14652,"kind":"checksLeader","node":"c","events":[586]},{"tMs":14655,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[585,589]},{"tMs":14808,"kind":"ask","what":"read","name":"alice","node":"a","events":[595]},{"tMs":14810,"kind":"checksLeader","node":"a","events":[596]},{"tMs":14812,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[595,599]},{"tMs":14965,"kind":"ask","what":"read","name":"alice","node":"c","events":[600]},{"tMs":14967,"kind":"checksLeader","node":"c","events":[601]},{"tMs":14970,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[600,604]},{"tMs":15123,"kind":"ask","what":"read","name":"alice","node":"a","events":[610]},{"tMs":15127,"kind":"checksLeader","node":"a","events":[611]},{"tMs":15130,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[610,613]},{"tMs":15282,"kind":"ask","what":"read","name":"alice","node":"c","events":[615]},{"tMs":15286,"kind":"checksLeader","node":"c","events":[616]},{"tMs":15289,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[615,618]},{"tMs":15441,"kind":"ask","what":"read","name":"alice","node":"a","events":[620]},{"tMs":15444,"kind":"checksLeader","node":"a","events":[621]},{"tMs":15447,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[620,623]},{"tMs":15600,"kind":"ask","what":"read","name":"alice","node":"c","events":[625]},{"tMs":15602,"kind":"checksLeader","node":"c","events":[626]},{"tMs":15606,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[625,628]},{"tMs":15758,"kind":"ask","what":"read","name":"alice","node":"a","events":[630]},{"tMs":15761,"kind":"checksLeader","node":"a","events":[631]},{"tMs":15764,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[630,633]},{"tMs":15916,"kind":"ask","what":"read","name":"alice","node":"c","events":[635]},{"tMs":15919,"kind":"checksLeader","node":"c","events":[636]},{"tMs":15923,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[635,638]},{"tMs":16074,"kind":"ask","what":"read","name":"alice","node":"a","events":[640]},{"tMs":16076,"kind":"checksLeader","node":"a","events":[641]},{"tMs":16079,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[640,644]},{"tMs":16231,"kind":"ask","what":"read","name":"alice","node":"c","events":[645]},{"tMs":16232,"kind":"checksLeader","node":"c","events":[646]},{"tMs":16235,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[645,649]},{"tMs":16387,"kind":"ask","what":"read","name":"alice","node":"a","events":[650]},{"tMs":16389,"kind":"checksLeader","node":"a","events":[651]},{"tMs":16392,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[650,654]},{"tMs":16545,"kind":"ask","what":"read","name":"alice","node":"c","events":[655]},{"tMs":16546,"kind":"checksLeader","node":"c","events":[656]},{"tMs":16548,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[655,659]},{"tMs":16701,"kind":"ask","what":"read","name":"alice","node":"a","events":[660]},{"tMs":16702,"kind":"checksLeader","node":"a","events":[661]},{"tMs":16705,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[660,663]},{"tMs":16857,"kind":"ask","what":"read","name":"alice","node":"c","events":[665]},{"tMs":16861,"kind":"checksLeader","node":"c","events":[666]},{"tMs":16864,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[665,668]},{"tMs":17017,"kind":"ask","what":"read","name":"alice","node":"a","events":[670]},{"tMs":17020,"kind":"checksLeader","node":"a","events":[671]},{"tMs":17024,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[670,673]},{"tMs":17176,"kind":"ask","what":"read","name":"alice","node":"c","events":[675]},{"tMs":17179,"kind":"checksLeader","node":"c","events":[676]},{"tMs":17183,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[675,679]},{"tMs":17334,"kind":"ask","what":"read","name":"alice","node":"a","events":[680]},{"tMs":17338,"kind":"checksLeader","node":"a","events":[681]},{"tMs":17341,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[680,683]},{"tMs":17492,"kind":"ask","what":"read","name":"alice","node":"c","events":[685]},{"tMs":17496,"kind":"checksLeader","node":"c","events":[686]},{"tMs":17500,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[685,689]},{"tMs":17652,"kind":"ask","what":"read","name":"alice","node":"a","events":[690]},{"tMs":17654,"kind":"checksLeader","node":"a","events":[691]},{"tMs":17657,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[690,693]},{"tMs":17808,"kind":"ask","what":"read","name":"alice","node":"c","events":[700]},{"tMs":17810,"kind":"checksLeader","node":"c","events":[701]},{"tMs":17812,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[700,703]},{"tMs":17963,"kind":"ask","what":"read","name":"alice","node":"a","events":[705]},{"tMs":17966,"kind":"checksLeader","node":"a","events":[706]},{"tMs":17969,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[705,709]},{"tMs":18121,"kind":"ask","what":"read","name":"alice","node":"c","events":[715]},{"tMs":18123,"kind":"checksLeader","node":"c","events":[716]},{"tMs":18126,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[715,719]},{"tMs":18278,"kind":"ask","what":"read","name":"alice","node":"a","events":[720]},{"tMs":18281,"kind":"checksLeader","node":"a","events":[721]},{"tMs":18284,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[720,724]},{"tMs":18436,"kind":"ask","what":"read","name":"alice","node":"c","events":[725]},{"tMs":18438,"kind":"checksLeader","node":"c","events":[726]},{"tMs":18442,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[725,728]},{"tMs":18593,"kind":"ask","what":"read","name":"alice","node":"a","events":[730]},{"tMs":18595,"kind":"checksLeader","node":"a","events":[731]},{"tMs":18597,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[730,734]},{"tMs":18750,"kind":"ask","what":"read","name":"alice","node":"c","events":[735]},{"tMs":18753,"kind":"checksLeader","node":"c","events":[736]},{"tMs":18757,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[735,739]},{"tMs":18909,"kind":"ask","what":"read","name":"alice","node":"a","events":[740]},{"tMs":18913,"kind":"checksLeader","node":"a","events":[741]},{"tMs":18916,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[740,743]},{"tMs":19068,"kind":"ask","what":"read","name":"alice","node":"c","events":[745]},{"tMs":19071,"kind":"checksLeader","node":"c","events":[746]},{"tMs":19074,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[745,748]},{"tMs":19225,"kind":"ask","what":"read","name":"alice","node":"a","events":[750]},{"tMs":19228,"kind":"checksLeader","node":"a","events":[751]},{"tMs":19231,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[750,753]},{"tMs":19382,"kind":"ask","what":"read","name":"alice","node":"c","events":[755]},{"tMs":19384,"kind":"checksLeader","node":"c","events":[756]},{"tMs":19388,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[755,758]},{"tMs":19539,"kind":"ask","what":"read","name":"alice","node":"a","events":[760]},{"tMs":19541,"kind":"checksLeader","node":"a","events":[761]},{"tMs":19544,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[760,764]},{"tMs":19695,"kind":"ask","what":"read","name":"alice","node":"c","events":[765]},{"tMs":19697,"kind":"checksLeader","node":"c","events":[766]},{"tMs":19701,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[765,769]},{"tMs":19853,"kind":"ask","what":"read","name":"alice","node":"a","events":[770]},{"tMs":19855,"kind":"checksLeader","node":"a","events":[771]},{"tMs":19858,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[770,774]},{"tMs":20009,"kind":"ask","what":"read","name":"alice","node":"c","events":[775]},{"tMs":20011,"kind":"checksLeader","node":"c","events":[776]},{"tMs":20012,"kind":"claims","node":"c","epoch":2,"events":[778]},{"tMs":20015,"kind":"restores","node":"c","bytes":407,"events":[781]},{"tMs":20016,"kind":"restores","node":"c","bytes":125,"events":[782]},{"tMs":20016,"kind":"restores","node":"c","bytes":125,"events":[783]},{"tMs":20027,"kind":"savesSnapshot","node":"c","bytes":307,"events":[784]},{"tMs":20027,"kind":"leads","node":"c","epoch":2,"events":[785]},{"tMs":20030,"kind":"answer","what":"read","node":"c","count":3,"events":[775,787]},{"tMs":20030,"kind":"ask","what":"add","name":"alice","node":"a","events":[788]},{"tMs":20031,"kind":"checksLeader","node":"a","events":[789]},{"tMs":20034,"kind":"savesCommit","node":"c","bytes":122,"events":[790]},{"tMs":20034,"kind":"checksLeader","node":"c","events":[791]},{"tMs":20035,"kind":"answer","what":"add","node":"a","count":4,"events":[788,793]},{"tMs":20035,"kind":"ask","what":"add","name":"alice","node":"c","events":[794]},{"tMs":20037,"kind":"savesCommit","node":"c","bytes":125,"events":[795]},{"tMs":20037,"kind":"checksLeader","node":"c","events":[796]},{"tMs":20038,"kind":"answer","what":"add","node":"c","count":5,"events":[794,798]}]},
  handover: {"schema":1,"kind":"recorded","experiment":"handover","recordedAt":"2026-12-30T11:16:30.992Z","platform":{"os":"darwin","arch":"arm64","kernel":"27.2.0","node":"v25.8.2"},"workerd":{"package":"1.20261227.1","version":"workerd 2026-12-27\nv8 16.1.169.4"},"setting":"Three workerd processes and a test object store on one computer. Not three machines.","leader":{"before":{"node":"b","epoch":1},"after":{"node":"a","epoch":2}},"leaseExpiresMs":19865,"signalToFirstAnswerMs":44,"moments":[{"tMs":1,"kind":"ask","what":"add","name":"alice","node":"b","events":[62]},{"tMs":3,"kind":"leads","node":"b","epoch":1,"events":[64]},{"tMs":6,"kind":"savesCommit","node":"b","bytes":407,"events":[65]},{"tMs":6,"kind":"checksLeader","node":"b","events":[66]},{"tMs":6,"kind":"answer","what":"add","node":"b","count":1,"events":[62,68]},{"tMs":6,"kind":"ask","what":"add","name":"alice","node":"a","events":[69]},{"tMs":8,"kind":"checksLeader","node":"a","events":[70]},{"tMs":9,"kind":"savesCommit","node":"b","bytes":125,"events":[72]},{"tMs":10,"kind":"checksLeader","node":"b","events":[73]},{"tMs":10,"kind":"answer","what":"add","node":"a","count":2,"events":[69,75]},{"tMs":10,"kind":"ask","what":"add","name":"alice","node":"c","events":[76]},{"tMs":11,"kind":"checksLeader","node":"c","events":[77]},{"tMs":13,"kind":"savesCommit","node":"b","bytes":125,"events":[78]},{"tMs":13,"kind":"checksLeader","node":"b","events":[79]},{"tMs":13,"kind":"answer","what":"add","node":"c","count":3,"events":[76,81]},{"tMs":14,"kind":"signal","node":"b","signal":"SIGTERM","events":[82]},{"tMs":14,"kind":"ask","what":"read","name":"alice","node":"a","events":[83]},{"tMs":14,"kind":"checksLeader","node":"b","events":[84]},{"tMs":15,"kind":"released","node":"b","epoch":1,"events":[86]},{"tMs":16,"kind":"checksLeader","node":"b","events":[88]},{"tMs":18,"kind":"noAnswer","what":"read","node":"a","error":"ECONNRESET","events":[83,93]},{"tMs":30,"kind":"ask","what":"read","name":"alice","node":"c","events":[94]},{"tMs":31,"kind":"checksLeader","node":"b","events":[95]},{"tMs":32,"kind":"noAnswer","what":"read","node":"c","error":"ECONNRESET","events":[94,97]},{"tMs":44,"kind":"ask","what":"read","name":"alice","node":"a","events":[98]},{"tMs":45,"kind":"checksLeader","node":"a","events":[99]},{"tMs":45,"kind":"claims","node":"a","epoch":2,"events":[100]},{"tMs":47,"kind":"restores","node":"a","bytes":407,"events":[103]},{"tMs":47,"kind":"restores","node":"a","bytes":125,"events":[104]},{"tMs":47,"kind":"restores","node":"a","bytes":125,"events":[105]},{"tMs":56,"kind":"savesSnapshot","node":"a","bytes":307,"events":[106]},{"tMs":57,"kind":"leads","node":"a","epoch":2,"events":[107]},{"tMs":58,"kind":"answer","what":"read","node":"a","count":3,"events":[98,109]},{"tMs":58,"kind":"ask","what":"add","name":"alice","node":"a","events":[110]},{"tMs":59,"kind":"savesCommit","node":"a","bytes":122,"events":[111]},{"tMs":59,"kind":"checksLeader","node":"a","events":[112]},{"tMs":60,"kind":"answer","what":"add","node":"a","count":4,"events":[110,114]},{"tMs":60,"kind":"ask","what":"add","name":"alice","node":"c","events":[115]},{"tMs":60,"kind":"checksLeader","node":"c","events":[116]},{"tMs":61,"kind":"savesCommit","node":"a","bytes":125,"events":[117]},{"tMs":61,"kind":"checksLeader","node":"a","events":[118]},{"tMs":62,"kind":"answer","what":"add","node":"c","count":5,"events":[115,120]},{"tMs":5027,"kind":"exit","node":"b","code":0,"signal":null,"events":[141]}]}
};

const CSS_TEXT = "/* Shared tokens matching preview/shallows/src/styles.css */\n.dm-root,\n.dm-page {\n  color-scheme: light dark;\n  --bg: light-dark(#ffffff, #0d0d0d);\n  --sub: light-dark(#f9f9f9, #161616);\n  --ink: light-dark(#0d0d0d, #ffffff);\n  --inv: light-dark(#ffffff, #0d0d0d);\n  --mid: light-dark(#5d5d5d, #afafaf);\n  --dim: light-dark(#767676, #8f8f8f);\n  --ring: light-dark(#b9b9b9, #4f4f4f);\n  --soft: light-dark(#ededed, #282828);\n  --line: light-dark(#0000001a, #ffffff1f);\n  --blue: light-dark(#0285ff, #339cff);\n  --on-blue: light-dark(#ffffff, #0a1420);\n  --red: light-dark(#e02e2a, #ff6764);\n  --ease: cubic-bezier(.19, 1, .22, 1);\n}\n\n:root[data-theme=\"light\"] .dm-root,\n:root[data-theme=\"light\"] .dm-page { color-scheme: light; }\n:root[data-theme=\"dark\"] .dm-root,\n:root[data-theme=\"dark\"] .dm-page { color-scheme: dark; }\n\n.dm-root *,\n.dm-root *::before,\n.dm-root *::after {\n  box-sizing: border-box;\n  min-width: 0;\n}\n\n.dm-root {\n  background: var(--bg);\n  color: var(--ink);\n  font: 400 16px/1.5 ui-sans-serif, -apple-system, system-ui, \"Segoe UI\", \"Noto Sans\", Helvetica, Arial, sans-serif;\n  -webkit-font-smoothing: antialiased;\n  max-width: 1000px;\n}\n\n:where(.dm-root button) {\n  font: inherit;\n  color: inherit;\n  border: 0;\n  background: none;\n  cursor: pointer;\n  padding: 0;\n  -webkit-tap-highlight-color: transparent;\n}\n\n.dm-root :focus-visible {\n  outline: 2px solid var(--blue);\n  outline-offset: 3px;\n}\n\n.dm-root [hidden] {\n  display: none !important;\n}\n\n.dm-sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0, 0, 0, 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n.dm-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n}\n\n.dm-sans {\n  font-family: ui-sans-serif, -apple-system, system-ui, \"Segoe UI\", \"Noto Sans\", Helvetica, Arial, sans-serif;\n}\n\n/* Workspace grid: stage stays fixed in column 1 so toggling Details never moves it */\n.dm-workspace {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 16px;\n  align-items: start;\n}\n\n@media (min-width: 980px) {\n  .dm-workspace {\n    grid-template-columns: 632px minmax(290px, 1fr);\n    gap: 18px;\n  }\n}\n\n.dm-main {\n  width: 100%;\n  max-width: 680px;\n}\n\n@media (min-width: 980px) {\n  .dm-main,\n  .dm-top {\n    max-width: 632px;\n  }\n}\n\n/* Top bar: mode switch + Details toggle */\n.dm-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 12px;\n  max-width: 680px;\n}\n\n.dm-switch {\n  display: inline-flex;\n  align-items: center;\n  background: var(--soft);\n  border-radius: 99px;\n  padding: 3px;\n  gap: 2px;\n  max-width: 100%;\n}\n\n.dm-mode-btn {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 38px;\n  padding: 0 13px;\n  border-radius: 99px;\n  font-size: 14px;\n  font-weight: 500;\n  color: var(--mid);\n  white-space: nowrap;\n  transition: background 0.16s var(--ease), color 0.16s var(--ease);\n}\n\n.dm-mode-btn[aria-pressed=\"true\"] {\n  background: var(--bg);\n  color: var(--ink);\n  box-shadow: 0 1px 2px var(--line);\n}\n\n.dm-mode-time {\n  font-size: 12px;\n  color: var(--dim);\n}\n\n.dm-mode-btn[aria-pressed=\"true\"] .dm-mode-time {\n  color: var(--mid);\n}\n\n.dm-top-actions {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.dm-pill-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 44px;\n  padding: 0 16px;\n  border-radius: 99px;\n  font-size: 14px;\n  font-weight: 500;\n  background: var(--soft);\n  color: var(--ink);\n  white-space: nowrap;\n  transition: box-shadow 0.16s var(--ease), background 0.16s var(--ease);\n}\n\n.dm-pill-btn:hover {\n  box-shadow: inset 0 0 0 1px var(--ring);\n}\n\n.dm-pill-btn[aria-pressed=\"true\"] {\n  background: var(--ink);\n  color: var(--inv);\n}\n\n/* Stage */\n.dm-stage {\n  width: 100%;\n  border-radius: 14px;\n  background: var(--bg);\n  border: 1px solid var(--line);\n  padding: 8px 4px 4px;\n}\n\n.dm-svg {\n  display: block;\n  width: 100%;\n  height: auto;\n}\n\n.dm-svg-narrow {\n  display: none;\n}\n\n@media (max-width: 589px) {\n  .dm-svg-wide {\n    display: none;\n  }\n  .dm-svg-narrow {\n    display: block;\n  }\n  .dm-mode-btn {\n    padding: 0 10px;\n    font-size: 13px;\n  }\n}\n\n/* One plain sentence below the stage */\n.dm-sentence {\n  margin: 12px 0 10px;\n  min-height: 24px;\n  font-size: 15px;\n  line-height: 1.45;\n  color: var(--ink);\n}\n\n/* Controls row */\n.dm-controls {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.dm-play-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 78px;\n  min-height: 44px;\n  padding: 0 18px;\n  border-radius: 99px;\n  background: var(--ink);\n  color: var(--inv);\n  font-size: 14px;\n  font-weight: 500;\n}\n\n.dm-step-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 44px;\n  min-height: 44px;\n  border-radius: 99px;\n  background: var(--soft);\n  color: var(--ink);\n  font-size: 18px;\n  line-height: 1;\n}\n\n.dm-step-btn:hover {\n  box-shadow: inset 0 0 0 1px var(--ring);\n}\n\n.dm-scrub-wrap {\n  position: relative;\n  flex: 1 1 140px;\n  display: flex;\n  align-items: center;\n  min-height: 44px;\n}\n\n.dm-scrub {\n  width: 100%;\n  margin: 0;\n  accent-color: var(--ink);\n  cursor: pointer;\n  height: 28px;\n}\n\n.dm-clock {\n  font-size: 13px;\n  color: var(--mid);\n  white-space: nowrap;\n  min-width: 64px;\n  text-align: right;\n}\n\n/* Quiet single-line timing note */\n.dm-timing-note {\n  margin: 6px 0 0;\n  font-size: 13px;\n  line-height: 1.4;\n  color: var(--dim);\n}\n\n/* Details inspector (raw moments beside stage on wide screens, below on narrow) */\n.dm-inspector {\n  border: 1px solid var(--line);\n  border-radius: 14px;\n  background: var(--sub);\n  overflow: hidden;\n  display: flex;\n  flex-direction: column;\n}\n\n.dm-inspector-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 10px 14px;\n  border-bottom: 1px solid var(--line);\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--ink);\n}\n\n.dm-inspector-meta {\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--dim);\n}\n\n.dm-ledger {\n  padding: 10px 14px;\n  border-bottom: 1px solid var(--line);\n  font-size: 13px;\n  line-height: 1.45;\n  color: var(--mid);\n  display: grid;\n  gap: 4px;\n}\n\n.dm-ledger strong {\n  color: var(--ink);\n  font-weight: 600;\n}\n\n.dm-moments {\n  max-height: 310px;\n  overflow-y: auto;\n  padding: 4px 0;\n}\n\n.dm-moment-row {\n  width: 100%;\n  display: grid;\n  grid-template-columns: 58px 94px 14px minmax(0, 1fr);\n  gap: 5px;\n  align-items: baseline;\n  padding: 5px 10px;\n  font-size: 12px;\n  line-height: 1.35;\n  text-align: left;\n  color: var(--mid);\n  white-space: nowrap;\n}\n\n.dm-moment-row:hover {\n  background: var(--soft);\n}\n\n.dm-moment-row.is-active {\n  background: var(--soft);\n  color: var(--ink);\n  font-weight: 600;\n}\n\n.dm-moment-row.is-red {\n  color: var(--red);\n}\n\n.dm-moment-row.is-active.is-red {\n  color: var(--red);\n}\n\n.dm-moment-detail {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* 4-panel still storyboard (no-JS, print, reduced motion) */\n.dm-still {\n  max-width: 680px;\n}\n\n.dm-still-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 10px;\n}\n\n@media (max-width: 639px) {\n  .dm-still-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 10px;\n  }\n}\n\n.dm-still-card {\n  margin: 0;\n  border: 1px solid var(--line);\n  border-radius: 12px;\n  background: var(--bg);\n  padding: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.dm-still-svg {\n  display: block;\n  width: 100%;\n  height: auto;\n}\n\n.dm-still-cap {\n  font-size: 12px;\n  line-height: 1.35;\n  color: var(--ink);\n}\n\n.dm-still-cap strong {\n  display: block;\n  font-size: 13px;\n  font-weight: 600;\n  margin-bottom: 2px;\n}\n\n.dm-still-bar {\n  margin-top: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n}\n\n/* Footer note */\n.dm-foot {\n  margin: 14px 0 0;\n  max-width: 680px;\n  font-size: 13px;\n  line-height: 1.45;\n  color: var(--dim);\n}\n\n/* Print: always show the 4-panel still storyboard */\n@media print {\n  .dm-interactive {\n    display: none !important;\n  }\n  .dm-still {\n    display: block !important;\n  }\n  .dm-still-bar {\n    display: none !important;\n  }\n}\n\n/* Standalone page wrapper (machine.html) */\n.dm-page {\n  margin: 0;\n  padding: clamp(16px, 3vw, 36px) clamp(12px, 3vw, 32px) 48px;\n  background: var(--bg);\n  color: var(--ink);\n  font: 400 16px/1.55 ui-sans-serif, -apple-system, system-ui, \"Segoe UI\", \"Noto Sans\", Helvetica, Arial, sans-serif;\n}\n\n.dm-page-head {\n  max-width: 680px;\n  margin: 0 0 20px;\n}\n\n.dm-page-head h1 {\n  margin: 0 0 8px;\n  font-size: clamp(24px, 3.6vw, 36px);\n  line-height: 1.1;\n  font-weight: 600;\n  letter-spacing: -0.025em;\n}\n\n.dm-page-head p {\n  margin: 0;\n  font-size: 16px;\n  line-height: 1.5;\n  color: var(--mid);\n}\n";

// Pure deterministic state and timeline derivation from workerd *.replay.json traces.
// Every state returned by deriveState(recording, index) depends solely on recording.moments[0..index].

const NODES = ['a', 'b', 'c'];

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function formatClock(ms) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 10000) return `${(ms / 1000).toFixed(2)} s`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function formatExactSec(ms) {
  return `${(ms / 1000).toFixed(3)} s`;
}

function keyPoints(recording) {
  const ms = recording.moments;
  const findAns = (n, what = 'add') =>
    ms.findIndex((m) => m.kind === 'answer' && m.what === what && m.count === n);
  const signal = ms.findIndex((m) => m.kind === 'signal');
  const exit = ms.findIndex((m) => m.kind === 'exit');
  const fail = ms.findIndex((m) => m.kind === 'noAnswer');
  const released = ms.findIndex((m) => m.kind === 'released');
  const claim = ms.findIndex((m) => m.kind === 'claims');
  const read = findAns(3, 'read');
  const halfTarget = recording.leaseExpiresMs / 2;
  const half = ms.findIndex((m) => m.tMs >= halfTarget && m.kind === 'noAnswer');
  return {
    one: findAns(1),
    two: findAns(2),
    three: findAns(3),
    signal,
    exit,
    fail,
    released,
    half: half >= 0 ? half : fail,
    claim,
    read,
    four: findAns(4),
    five: findAns(5),
  };
}

function storyboardIndices(recording) {
  const p = keyPoints(recording);
  if (recording.experiment === 'crash') {
    return [p.three, p.half, p.read, p.four];
  }
  return [p.three, p.released >= 0 ? p.released : p.fail, p.read, p.four];
}

function deriveState(recording, rawIndex) {
  const moments = recording.moments;
  const index = Math.max(0, Math.min(moments.length - 1, Math.floor(rawIndex)));
  const current = moments[index];
  const tMs = current.tMs;
  const pts = keyPoints(recording);

  const nodes = {
    a: { status: 'idle', hasAlice: false, exited: false, killed: false },
    b: { status: 'idle', hasAlice: false, exited: false, killed: false },
    c: { status: 'idle', hasAlice: false, exited: false, killed: false },
  };

  let leaderNode = null;
  let claimingNode = null;
  let epoch = 0;
  let recordNode = null;
  let recordEpoch = 0;
  let recordReleased = false;
  let count = null;
  let activeCount = null;

  const commits = [];
  let restoredCount = 0;
  let snapshot = null;

  let signalMs = null;
  let signalKind = null;
  let signalNode = null;
  let noAnswerCount = 0;
  let firstAnswerAfterSignalMs = null;
  let lastLeaderCheck = null;

  // Track write acknowledgement chain (save -> check -> answer) on each add request.
  let pendingAdd = null;
  let ack = null; // { ask, save, check, answer }
  let activeAckStep = null; // 'save' | 'check' | 'answer' | null

  for (let i = 0; i <= index; i++) {
    const m = moments[i];
    if (activeAckStep === 'answer' && i > 0) {
      activeAckStep = null;
    }
    switch (m.kind) {
      case 'ask':
        if (m.what === 'add') {
          pendingAdd = m;
          ack = { ask: m, save: null, check: null, answer: null };
          activeAckStep = null;
        } else {
          pendingAdd = null;
          activeAckStep = null;
        }
        break;
      case 'leads':
        leaderNode = m.node;
        claimingNode = null;
        epoch = m.epoch;
        recordNode = m.node;
        recordEpoch = m.epoch;
        recordReleased = false;
        break;
      case 'claims':
        claimingNode = m.node;
        leaderNode = null;
        epoch = m.epoch;
        recordNode = m.node;
        recordEpoch = m.epoch;
        recordReleased = false;
        break;
      case 'released':
        recordNode = null;
        recordReleased = true;
        if (leaderNode === m.node) leaderNode = null;
        break;
      case 'savesCommit':
        commits.push({
          bytes: m.bytes,
          node: m.node,
          tMs: m.tMs,
          epoch: epoch || 1,
          restored: false,
          compacted: false,
          eventId: m.events.at(-1),
        });
        if (pendingAdd && ack && !ack.answer && m.node === leaderNode) {
          ack = { ...ack, save: m };
          activeAckStep = 'save';
        }
        break;
      case 'checksLeader':
        lastLeaderCheck = m;
        if (pendingAdd && ack && ack.save && !ack.answer && m.node === ack.save.node) {
          ack = { ...ack, check: m };
          activeAckStep = 'check';
        }
        break;
      case 'restores':
        if (restoredCount < commits.length && commits[restoredCount].bytes === m.bytes) {
          commits[restoredCount].restored = true;
        }
        restoredCount++;
        break;
      case 'savesSnapshot':
        snapshot = { bytes: m.bytes, node: m.node, tMs: m.tMs, eventId: m.events.at(-1) };
        for (const c of commits) {
          if (c.restored) c.compacted = true;
        }
        break;
      case 'answer':
        count = m.count;
        if (pendingAdd && m.what === 'add' && ack && ack.ask.events[0] === m.events[0]) {
          ack = { ...ack, answer: m };
          activeAckStep = 'answer';
          pendingAdd = null;
        }
        if (signalMs !== null && firstAnswerAfterSignalMs === null) {
          firstAnswerAfterSignalMs = m.tMs;
        }
        break;
      case 'signal':
        pendingAdd = null;
        activeAckStep = null;
        signalMs = m.tMs;
        signalKind = m.signal;
        signalNode = m.node;
        if (m.signal === 'SIGKILL') {
          nodes[m.node].killed = true;
          if (leaderNode === m.node) leaderNode = null;
        }
        break;
      case 'exit':
        nodes[m.node].exited = true;
        if (m.signal === 'SIGKILL') nodes[m.node].killed = true;
        if (leaderNode === m.node) leaderNode = null;
        break;
      case 'noAnswer':
        noAnswerCount++;
        break;
      default:
        throw new Error(`Unknown moment kind: ${m.kind}`);
    }
  }

  for (const id of NODES) {
    if (nodes[id].killed) {
      nodes[id].status = 'killed';
    } else if (nodes[id].exited) {
      nodes[id].status = 'exited';
    } else if (leaderNode === id) {
      nodes[id].status = 'leading';
      nodes[id].hasAlice = true;
    } else if (claimingNode === id) {
      nodes[id].status = 'claiming';
    } else if (signalNode === id && signalKind === 'SIGTERM' && recordReleased && !nodes[id].exited) {
      nodes[id].status = 'stopping';
    } else {
      nodes[id].status = 'idle';
    }
  }

  // Only show count inside alice once the current leader has answered (or before crash after first answer).
  if (leaderNode) {
    if (leaderNode === recording.leader.before.node) {
      activeCount = count;
    } else if (index >= pts.read) {
      activeCount = count;
    }
  }

  const leaseExpiresMs = recording.leaseExpiresMs;
  const leaseExpired = recordEpoch === 1 && !recordReleased && tMs >= leaseExpiresMs;
  let leaseRemainingMs = 0;
  let leaseFraction = 0;
  if (recordEpoch === 1 && !recordReleased && recordNode !== null) {
    leaseRemainingMs = Math.max(0, leaseExpiresMs - tMs);
    leaseFraction = Math.max(0, Math.min(1, leaseRemainingMs / leaseExpiresMs));
  } else if (recordEpoch >= 2) {
    leaseRemainingMs = 20000;
    leaseFraction = 1;
  }

  let phase = 'before';
  if (signalMs !== null) {
    if (firstAnswerAfterSignalMs !== null) phase = 'after';
    else if (claimingNode !== null || (leaderNode !== null && epoch >= 2)) phase = 'recovering';
    else phase = 'silence';
  }

  const elapsedSinceSignalMs = signalMs === null ? 0 : Math.max(0, tMs - signalMs);
  const recoveryMs =
    firstAnswerAfterSignalMs !== null && signalMs !== null
      ? firstAnswerAfterSignalMs - signalMs
      : null;

  const state = {
    experiment: recording.experiment,
    index,
    totalMoments: moments.length,
    tMs,
    current,
    phase,
    nodes,
    alice: {
      node: leaderNode,
      claimingNode,
      epoch,
      count,
      activeCount,
    },
    lock: {
      node: recordNode,
      epoch: recordEpoch,
      released: recordReleased,
      expired: leaseExpired,
      expiresMs: leaseExpiresMs,
      remainingMs: leaseRemainingMs,
      fraction: leaseFraction,
      lastCheck: lastLeaderCheck,
    },
    store: {
      commits,
      restoredCount,
      snapshot,
    },
    silence: {
      signalMs,
      signalKind,
      signalNode,
      noAnswerCount,
      elapsedMs: elapsedSinceSignalMs,
      recoveryMs,
      recordedTotalMs: recording.signalToFirstAnswerMs,
    },
    ack: {
      chain: ack,
      step: activeAckStep,
    },
  };

  state.sentence = describePlain(state);
  state.detailSentence = describeDetail(state);
  return state;
}

function up(n) {
  return n ? n.toUpperCase() : '';
}

function describePlain(s) {
  const m = s.current;
  const node = up(m.node);
  const leader = up(s.alice.node);
  switch (m.kind) {
    case 'ask':
      if (m.what === 'add') return 'Someone asks alice to add one.';
      if (s.phase === 'silence') {
        return s.experiment === 'crash'
          ? 'Someone asks for the count while the lock is still running out.'
          : 'Someone asks for the count as the lock is handed back.';
      }
      return 'Someone asks alice for the count.';
    case 'leads':
      return m.epoch === 1
        ? `Process ${node} runs alice and holds its lock.`
        : `Process ${node} now runs alice with a fresh lock.`;
    case 'claims':
      return s.experiment === 'crash'
        ? `The old lock ran out; process ${node} claims alice.`
        : `The lock was handed back; process ${node} claims alice.`;
    case 'released':
      return `Asked to stop, process ${node} hands the lock back.`;
    case 'savesCommit':
      return `Process ${node} saves a piece to the shelf outside the process.`;
    case 'checksLeader':
      if (s.phase === 'silence') {
        return s.experiment === 'crash'
          ? `Process ${node} sees the lock still belongs to ${up(s.lock.node)} and waits.`
          : `Process ${node} checks whether the lock is free.`;
      }
      if (s.ack.step === 'check') {
        return `Process ${node} checks that it still holds the lock before answering.`;
      }
      return `Process ${node} checks who holds alice’s lock.`;
    case 'restores':
      return `Process ${node} reads saved piece ${s.store.restoredCount} of 3 from the shelf.`;
    case 'savesSnapshot':
      return `Process ${node} writes a combined copy of the three pieces to the shelf.`;
    case 'answer':
      if (m.what === 'read' && s.silence.recoveryMs !== null) {
        const secs = s.experiment === 'crash'
          ? `${(s.silence.recoveryMs / 1000).toFixed(2)} s`
          : `${s.silence.recoveryMs} ms`;
        return `After ${secs}, process ${leader || node} answers 3.`;
      }
      return `Alice answers ${m.count}.`;
    case 'signal':
      return m.signal === 'SIGKILL'
        ? `Process ${node} is killed; its saved pieces stay on the shelf, and its lock remains.`
        : `Process ${node} is asked to stop.`;
    case 'exit':
      return m.signal === 'SIGKILL'
        ? `Process ${node} is gone, while its lock still holds.`
        : `Process ${node} finishes shutting down cleanly.`;
    case 'noAnswer':
      if (s.experiment === 'crash') {
        const rem = (s.lock.remainingMs / 1000).toFixed(1);
        return `No answer yet; the lock on ${up(s.lock.node)} still has ${rem} s left.`;
      }
      return 'No answer during the brief handover.';
    default:
      return '';
  }
}

function describeDetail(s) {
  const m = s.current;
  const node = up(m.node);
  const ev = m.events.map((e) => `#${e}`).join(', ');
  switch (m.kind) {
    case 'ask':
      return `t=${m.tMs} ms · ask ${m.what} via ${node} (${ev}).`;
    case 'leads':
      return `t=${m.tMs} ms · ${node} writes leader record, epoch ${m.epoch} (${ev}).`;
    case 'claims':
      return `t=${m.tMs} ms · ${node} claims leader record, epoch ${m.epoch} (${ev}).`;
    case 'released':
      return `t=${m.tMs} ms · ${node} clears leader record, epoch ${m.epoch} (${ev}).`;
    case 'savesCommit':
      return `t=${m.tMs} ms · save: ${node} writes ${m.bytes} B commit to store (${ev}).`;
    case 'checksLeader':
      return `t=${m.tMs} ms · check: ${node} reads leader record (${ev}).`;
    case 'restores':
      return `t=${m.tMs} ms · restore: ${node} reads ${m.bytes} B commit (${s.store.restoredCount}/3, ${ev}).`;
    case 'savesSnapshot':
      return `t=${m.tMs} ms · snapshot: ${node} writes ${m.bytes} B snapshot (${ev}).`;
    case 'answer':
      return `t=${m.tMs} ms · answer: ${m.what} returns count=${m.count} via ${node} (${ev}).`;
    case 'signal':
      return `t=${m.tMs} ms · ${node} receives ${m.signal} (${ev}).`;
    case 'exit':
      return `t=${m.tMs} ms · ${node} exits (${m.signal || `code ${m.code}`}, ${ev}).`;
    case 'noAnswer':
      return `t=${m.tMs} ms · noAnswer via ${node}: ${m.error} (${ev}).`;
    default:
      return '';
  }
}

// Monotonic display-time schedule.
// Killed (crash): 23.6 s total (~9.3 s silence).
// Asked to stop (handover): 13.8 s total (~1.4 s silence).
function buildTimeline(recording) {
  const pts = keyPoints(recording);
  const ms = recording.moments;
  const isCrash = recording.experiment === 'crash';

  const anchors = isCrash
    ? [
        [0, 0],
        [pts.one, 1400],
        [pts.two, 3100],
        [pts.three, 4800],
        [pts.signal, 5800],
        [pts.exit, 6600],
        [pts.claim - 1, 13100, 'real'],
        [pts.claim, 13500],
        [pts.read, 15100],
        [pts.four, 18800],
        [pts.five, 21400],
      ]
    : [
        [0, 0],
        [pts.one, 1300],
        [pts.two, 2800],
        [pts.three, 4400],
        [pts.signal, 5200],
        [pts.released, 5700],
        [pts.claim, 6200],
        [pts.read, 7000],
        [pts.four, 9600],
        [pts.five, 11600],
        [pts.exit, 12800],
      ];

  const playTimes = new Array(ms.length);
  playTimes[0] = 0;

  for (let a = 1; a < anchors.length; a++) {
    const [lo, startMs] = anchors[a - 1];
    const [hi, endMs, mode] = anchors[a];
    const spanIdx = Math.max(1, hi - lo);
    const spanT = Math.max(1, ms[hi].tMs - ms[lo].tMs);
    for (let i = lo; i <= hi; i++) {
      const byIdx = (i - lo) / spanIdx;
      const byT = (ms[i].tMs - ms[lo].tMs) / spanT;
      const u = mode === 'real' ? byT * 0.92 + byIdx * 0.08 : byIdx;
      playTimes[i] = Math.round(startMs + (endMs - startMs) * u);
    }
  }

  // Guarantee strict monotonicity so every moment has a unique scrub position.
  for (let i = 1; i < playTimes.length; i++) {
    if (playTimes[i] <= playTimes[i - 1]) {
      playTimes[i] = playTimes[i - 1] + 1;
    }
  }

  const endPad = isCrash ? 600 : 400;
  const totalPlayMs = playTimes[playTimes.length - 1] + endPad;
  const signalPlayMs = playTimes[pts.signal];
  const readPlayMs = playTimes[pts.read];

  return {
    playTimes,
    totalPlayMs,
    signalPlayMs,
    readPlayMs,
    silencePlayMs: readPlayMs - signalPlayMs,
    points: pts,
  };
}

function momentIndexAtPlayTime(timeline, playMs) {
  const arr = timeline.playTimes;
  if (playMs <= arr[0]) return 0;
  if (playMs >= arr[arr.length - 1]) return arr.length - 1;
  let lo = 0;
  let hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid] <= playMs) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}


// SVG stage renderer for "The disappearing machine".
// Visual sibling of preview/shallows/src/opening.js: same palette tokens, circle/nameplate
// language, blue saved tiles, red crash marks, and calm spacing.
// Two dedicated drawings: wide (viewBox 680x340) for >=590px and narrow (viewBox 300x410)
// for phones (<590px) so every label is drawn at >=12 CSS px, never shrunk.


function padlockIcon(x, y, color, open = false) {
  // 14x16 padlock icon anchored at (x, y)
  const shackle = open
    ? `M ${x + 3.5} ${y + 6.5} V ${y + 3.8} a 3.5 3.5 0 0 1 6.7 -1.2`
    : `M ${x + 3.5} ${y + 6.5} V ${y + 4} a 3.5 3.5 0 0 1 7 0 V ${y + 6.5}`;
  return `<g aria-hidden="true">
    <path d="${shackle}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="${x + 1.5}" y="${y + 6.5}" width="11" height="8.5" rx="2.2" fill="none" stroke="${color}" stroke-width="1.6"/>
  </g>`;
}

function checkIcon(cx, cy, color = 'var(--on-blue)') {
  return `<path d="M ${cx - 4.5} ${cy + 0.5} L ${cx - 1.2} ${cy + 3.8} L ${cx + 4.8} ${cy - 3.2}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function renderWide(state, { details = false } = {}) {
  const m = state.current;
  const slots = [
    { id: 'a', label: 'A', x: 86, y: 66, w: 146, h: 132 },
    { id: 'b', label: 'B', x: 267, y: 66, w: 146, h: 132 },
    { id: 'c', label: 'C', x: 448, y: 66, w: 146, h: 132 },
  ];
  const slotById = Object.fromEntries(slots.map((s) => [s.id, s]));
  const personX = 340;
  const personY = 26;

  let out = '';

  // Details-only top-left write acknowledgement sequence: save -> check -> answer
  if (details) {
    const steps = [
      { key: 'save', label: '1 save', x: 24 },
      { key: 'check', label: '2 check', x: 96 },
      { key: 'answer', label: '3 answer', x: 176 },
    ];
    const chain = state.ack.chain;
    for (const st of steps) {
      const isCurrent = state.ack.step === st.key;
      const isDone =
        chain &&
        ((st.key === 'save' && chain.save) ||
          (st.key === 'check' && chain.check) ||
          (st.key === 'answer' && chain.answer));
      const fill = isCurrent ? 'var(--blue)' : isDone ? 'var(--soft)' : 'var(--bg)';
      const stroke = isCurrent ? 'var(--blue)' : isDone ? 'var(--ring)' : 'var(--line)';
      const ink = isCurrent ? 'var(--on-blue)' : isDone ? 'var(--ink)' : 'var(--dim)';
      const w = st.key === 'answer' ? 84 : st.key === 'check' ? 74 : 66;
      out += `<rect x="${st.x}" y="13" width="${w}" height="24" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`;
      out += `<text x="${st.x + w / 2}" y="29.5" text-anchor="middle" class="dm-mono" font-size="14" font-weight="500" fill="${ink}">${st.label}</text>`;
    }

    // Subtle ingress curve from person to entry node in Details mode only
    if (m.kind === 'ask' || m.kind === 'answer' || m.kind === 'noAnswer') {
      const target = slotById[m.node];
      if (target) {
        const tx = target.x + target.w / 2;
        const ty = target.y;
        const col = m.kind === 'noAnswer' ? 'var(--red)' : 'var(--blue)';
        out += `<path d="M ${personX} ${personY + 7} Q ${(personX + tx) / 2} ${(personY + ty) / 2 - 4} ${tx} ${ty - 2}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="${m.kind === 'ask' ? '4 3' : 'none'}" opacity="0.8"/>`;
      }
    }
  }

  // Person dot (sibling of opening.js)
  out += `<circle cx="${personX}" cy="${personY}" r="7.5" fill="var(--ink)"/>`;

  // Quiet status cue beside the person dot (no text clutter in first view)
  if (m.kind === 'ask') {
    out += `<circle cx="${personX + 19}" cy="${personY}" r="4.5" fill="var(--blue)"/>`;
  } else if (m.kind === 'noAnswer') {
    const cx = personX + 21;
    const cy = personY;
    out += `<path d="M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx + 5} ${cy - 5} L ${cx - 5} ${cy + 5}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
  } else if (m.kind === 'answer') {
    const rx = personX + 36;
    out += `<rect x="${rx - 18}" y="${personY - 13}" width="36" height="26" rx="13" fill="var(--blue)"/>`;
    out += `<text x="${rx}" y="${personY + 5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="var(--on-blue)">${m.count}</text>`;
  }

  // Three process places: A, B, C (empty when idle; never dormant copies of alice)
  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isClaiming = n.status === 'claiming';
    const isKilled = n.status === 'killed';
    const isExited = n.status === 'exited';
    const isStopping = n.status === 'stopping';

    const stroke = isKilled
      ? 'var(--red)'
      : isLeading || isClaiming
      ? 'var(--ink)'
      : 'var(--ring)';
    const sw = isLeading || isClaiming ? '1.8' : '1.35';
    const dash = isKilled || isExited || isStopping ? ' stroke-dasharray="5 4"' : '';
    const fill = isExited ? 'var(--bg)' : 'var(--sub)';

    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;

    const labelCol = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--mid)';
    out += `<text x="${s.x + s.w / 2}" y="${s.y + 22}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="${labelCol}">${s.label}</text>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 68;

    if (isKilled) {
      out += `<line x1="${cx - 14}" y1="${cy + 14}" x2="${cx + 14}" y2="${cy - 14}" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
      if (details) {
        out += `<text x="${cx}" y="${s.y + s.h - 14}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--red)">SIGKILL</text>`;
      }
    } else if (isExited) {
      if (details) {
        out += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--dim)">exit 0</text>`;
      }
    } else if (isLeading || isClaiming) {
      const R = 31;
      const working =
        isClaiming ||
        m.kind === 'savesCommit' ||
        m.kind === 'restores' ||
        m.kind === 'savesSnapshot' ||
        (m.kind === 'checksLeader' && m.node === s.id);

      // Filled circle = active leader; outline = claiming / waking (sibling of opening.js)
      if (isLeading) {
        out += `<circle class="alice" cx="${cx}" cy="${cy}" r="${R}" fill="var(--ink)"/>`;
        if (state.alice.activeCount !== null) {
          out += `<text class="alice-count dm-mono" x="${cx}" y="${cy + 9}" text-anchor="middle" font-size="26" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
        }
      } else {
        out += `<circle class="alice-claiming" cx="${cx}" cy="${cy}" r="${R}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;
      }

      if (working) {
        const arcR = R + 5.5;
        const circ = 2 * Math.PI * arcR;
        const dashLen = isClaiming ? circ * 0.42 : circ * 0.65;
        out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${dashLen.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      }

      // Monospace nameplate below circle (sibling of opening.js)
      const plateW = details ? 78 : 60;
      const plateLabel = details ? `alice · e${state.alice.epoch}` : 'alice';
      out += `<rect x="${cx - plateW / 2}" y="${s.y + s.h - 29}" width="${plateW}" height="22" rx="5" fill="var(--soft)"/>`;
      out += `<text x="${cx}" y="${s.y + s.h - 13.5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="500" fill="var(--ink)">${plateLabel}</text>`;
    }
  }

  // Shelf below (outside the processes): Lock (left) + Saved pieces (right)
  const shelfX = 48;
  const shelfY = 222;
  const shelfW = 584;
  const shelfH = 104;
  out += `<rect x="${shelfX}" y="${shelfY}" width="${shelfW}" height="${shelfH}" rx="12" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;
  out += `<line x1="${shelfX + 244}" y1="${shelfY + 14}" x2="${shelfX + 244}" y2="${shelfY + shelfH - 14}" stroke="var(--line)" stroke-width="1.2"/>`;

  // --- Left side of shelf: Lock with alice's name on it ---
  const lockX = shelfX + 18;
  const lockY = shelfY + 18;
  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen &&
    state.lock.epoch === 1 &&
    state.lock.node &&
    state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';

  out += padlockIcon(lockX, lockY, lockColor, lockOpen);

  const holderText = lockOpen ? 'open' : state.lock.node.toUpperCase();
  if (details) {
    const epStr = state.lock.epoch === 2 ? 'epoch 1 → 2' : state.lock.epoch === 1 ? 'epoch 1' : 'no epoch';
    out += `<text x="${lockX + 20}" y="${lockY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--ink)">Leader record · ${holderText}</text>`;
    out += `<text x="${lockX}" y="${lockY + 36}" class="dm-mono" font-size="14" fill="var(--mid)">${epStr}</text>`;
  } else {
    out += `<text x="${lockX + 20}" y="${lockY + 13}" class="dm-mono" font-size="14" font-weight="600" fill="var(--ink)">alice</text>`;
    out += `<text x="${lockX + 208}" y="${lockY + 13}" text-anchor="end" class="dm-mono" font-size="14" font-weight="600" fill="${lockColor}">${holderText}</text>`;
  }

  // Draining lock bar
  const barX = lockX;
  const barY = details ? lockY + 46 : lockY + 34;
  const barW = 208;
  const barH = 12;
  out += `<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="6" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fillW = Math.max(8, barW * state.lock.fraction);
    out += `<rect class="lock-bar-fill" x="${barX}" y="${barY}" width="${fillW.toFixed(1)}" height="${barH}" rx="6" fill="${lockColor}"/>`;
  }

  if (details) {
    let leaseText = 'no lease yet';
    if (state.lock.released) leaseText = 'released · epoch 1';
    else if (state.lock.expired) leaseText = `expired at ${formatClock(state.lock.expiresMs)}`;
    else if (state.lock.epoch === 1 && state.lock.node) {
      leaseText = `lease ${(state.lock.remainingMs / 1000).toFixed(1)} s left`;
    } else if (state.lock.epoch >= 2) {
      leaseText = 'lease 20 s nominal';
    }
    out += `<text x="${barX}" y="${barY + 28}" class="dm-mono" font-size="14" fill="${lockDanger ? 'var(--red)' : 'var(--mid)'}">${leaseText}</text>`;
  }

  // --- Right side of shelf: Saved pieces ---
  const saveX = shelfX + 264;
  const saveY = shelfY + 18;
  if (details) {
    out += `<text x="${saveX}" y="${saveY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--ink)">Saved commits</text>`;
  } else {
    out += `<text x="${saveX}" y="${saveY + 13}" class="dm-sans" font-size="14" font-weight="600" fill="var(--mid)">alice saved</text>`;
  }

  const commits = state.store.commits;
  if (details) {
    // Detailed commit tiles with byte sizes (407 B, 125 B, 125 B, ...) + 307 B snapshot outline
    const tileW = 54;
    const tileH = 26;
    const gap = 6;
    commits.forEach((c, idx) => {
      const tx = saveX + idx * (tileW + gap);
      const ty = saveY + 26;
      const fill = c.compacted ? 'var(--bg)' : 'var(--blue)';
      const stroke = 'var(--blue)';
      const ink = c.compacted ? 'var(--blue)' : 'var(--on-blue)';
      out += `<g class="commit-tile">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>`;
      out += `<text x="${tx + tileW / 2}" y="${ty + 17.5}" text-anchor="middle" class="dm-mono" font-size="14" font-weight="600" fill="${ink}">${c.bytes}</text>`;
      if (c.restored) {
        out += `<circle class="restored-mark" cx="${tx + tileW - 5}" cy="${ty + 5}" r="4" fill="var(--ink)"/>`;
      }
      out += `</g>`;
    });
    const metaY = saveY + 72;
    const restoredStr =
      state.store.restoredCount > 0
        ? `read ${commits.slice(0, state.store.restoredCount).map((c) => c.bytes).join(', ')} B`
        : commits.length > 0
        ? `${commits.map((c) => c.bytes).join(', ')} B`
        : 'none yet';
    const snapStr = state.store.snapshot ? ` · snap ${state.store.snapshot.bytes} B` : '';
    out += `<text x="${saveX}" y="${metaY}" class="dm-mono" font-size="13.5" fill="var(--mid)">${restoredStr}${snapStr}</text>`;
  } else {
    // Calm first-view blue tiles (sibling of opening.js database tiles)
    const tileW = 34;
    const tileH = 28;
    const gap = 10;
    commits.forEach((c, idx) => {
      const tx = saveX + idx * (tileW + gap);
      const ty = saveY + 30;
      const opacity = c.compacted ? '0.55' : '1';
      out += `<g class="commit-tile" opacity="${opacity}">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5.5" fill="var(--blue)"/>`;
      if (c.restored) {
        out += `<g class="restored-mark">${checkIcon(tx + tileW / 2, ty + tileH / 2)}</g>`;
      }
      out += `</g>`;
    });
  }

  return `<svg class="dm-svg dm-svg-wide" viewBox="0 0 680 340" role="img" aria-label="${esc(details ? state.detailSentence : state.sentence)}">${out}</svg>`;
}

function renderNarrow(state, { details = false } = {}) {
  // Dedicated phone drawing: viewBox 0 0 300 416 so 13-14px SVG font renders >= 12.8 CSS px at 320px!
  const m = state.current;
  const slots = [
    { id: 'a', label: 'A', x: 10, y: 54, w: 88, h: 122 },
    { id: 'b', label: 'B', x: 106, y: 54, w: 88, h: 122 },
    { id: 'c', label: 'C', x: 202, y: 54, w: 88, h: 122 },
  ];
  const personX = 150;
  const personY = 22;

  let out = '';

  // Person dot
  out += `<circle cx="${personX}" cy="${personY}" r="7" fill="var(--ink)"/>`;
  if (m.kind === 'ask') {
    out += `<circle cx="${personX + 18}" cy="${personY}" r="4.5" fill="var(--blue)"/>`;
  } else if (m.kind === 'noAnswer') {
    const cx = personX + 20;
    const cy = personY;
    out += `<path d="M ${cx - 5} ${cy - 5} L ${cx + 5} ${cy + 5} M ${cx + 5} ${cy - 5} L ${cx - 5} ${cy + 5}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
  } else if (m.kind === 'answer') {
    const rx = personX + 34;
    out += `<rect x="${rx - 16}" y="${personY - 12}" width="32" height="24" rx="12" fill="var(--blue)"/>`;
    out += `<text x="${rx}" y="${personY + 4.5}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="var(--on-blue)">${m.count}</text>`;
  }

  // Three process places A, B, C
  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isClaiming = n.status === 'claiming';
    const isKilled = n.status === 'killed';
    const isExited = n.status === 'exited';
    const isStopping = n.status === 'stopping';

    const stroke = isKilled
      ? 'var(--red)'
      : isLeading || isClaiming
      ? 'var(--ink)'
      : 'var(--ring)';
    const sw = isLeading || isClaiming ? '1.8' : '1.35';
    const dash = isKilled || isExited || isStopping ? ' stroke-dasharray="4 3"' : '';
    const fill = isExited ? 'var(--bg)' : 'var(--sub)';

    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`;

    const labelCol = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--mid)';
    out += `<text x="${s.x + s.w / 2}" y="${s.y + 20}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="${labelCol}">${s.label}</text>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 62;

    if (isKilled) {
      out += `<line x1="${cx - 12}" y1="${cy + 12}" x2="${cx + 12}" y2="${cy - 12}" stroke="var(--red)" stroke-width="2" stroke-linecap="round"/>`;
    } else if (isLeading || isClaiming) {
      const R = 25;
      const working =
        isClaiming ||
        m.kind === 'savesCommit' ||
        m.kind === 'restores' ||
        m.kind === 'savesSnapshot' ||
        (m.kind === 'checksLeader' && m.node === s.id);

      if (isLeading) {
        out += `<circle class="alice" cx="${cx}" cy="${cy}" r="${R}" fill="var(--ink)"/>`;
        if (state.alice.activeCount !== null) {
          out += `<text class="alice-count dm-mono" x="${cx}" y="${cy + 7.5}" text-anchor="middle" font-size="22" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
        }
      } else {
        out += `<circle class="alice-claiming" cx="${cx}" cy="${cy}" r="${R}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.8"/>`;
      }

      if (working) {
        const arcR = R + 4.5;
        const circ = 2 * Math.PI * arcR;
        const dashLen = isClaiming ? circ * 0.42 : circ * 0.65;
        out += `<circle cx="${cx}" cy="${cy}" r="${arcR}" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="${dashLen.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      }

      const plateW = details ? 70 : 54;
      const plateLabel = details ? `alice·e${state.alice.epoch}` : 'alice';
      out += `<rect x="${cx - plateW / 2}" y="${s.y + s.h - 27}" width="${plateW}" height="21" rx="5" fill="var(--soft)"/>`;
      out += `<text x="${cx}" y="${s.y + s.h - 12}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="500" fill="var(--ink)">${plateLabel}</text>`;
    }
  }

  // Stacked shelf below: Lock box (top), Saved box (bottom) — generous breathing room, >=13px text
  const lockBoxY = 194;
  const lockBoxH = 92;
  out += `<rect x="10" y="${lockBoxY}" width="280" height="${lockBoxH}" rx="10" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;

  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen &&
    state.lock.epoch === 1 &&
    state.lock.node &&
    state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';
  const holderText = lockOpen ? 'open' : state.lock.node.toUpperCase();

  out += padlockIcon(24, lockBoxY + 14, lockColor, lockOpen);
  if (details) {
    const epStr = state.lock.epoch === 2 ? 'e1→2' : state.lock.epoch === 1 ? 'e1' : 'e0';
    out += `<text x="44" y="${lockBoxY + 27}" class="dm-sans" font-size="13" font-weight="600" fill="var(--ink)">Leader record · ${holderText}</text>`;
    out += `<text x="276" y="${lockBoxY + 27}" text-anchor="end" class="dm-mono" font-size="13" fill="var(--mid)">${epStr}</text>`;
  } else {
    out += `<text x="44" y="${lockBoxY + 27}" class="dm-mono" font-size="13" font-weight="600" fill="var(--ink)">alice</text>`;
    out += `<text x="276" y="${lockBoxY + 27}" text-anchor="end" class="dm-mono" font-size="13" font-weight="600" fill="${lockColor}">${holderText}</text>`;
  }

  const barX = 24;
  const barY = lockBoxY + 42;
  const barW = 252;
  const barH = 12;
  out += `<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="6" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fillW = Math.max(8, barW * state.lock.fraction);
    out += `<rect class="lock-bar-fill" x="${barX}" y="${barY}" width="${fillW.toFixed(1)}" height="${barH}" rx="6" fill="${lockColor}"/>`;
  }

  if (details) {
    let leaseText = 'no lease yet';
    if (state.lock.released) leaseText = 'released · epoch 1';
    else if (state.lock.expired) leaseText = `expired at ${formatClock(state.lock.expiresMs)}`;
    else if (state.lock.epoch === 1 && state.lock.node) {
      leaseText = `lease ${(state.lock.remainingMs / 1000).toFixed(1)} s left`;
    } else if (state.lock.epoch >= 2) {
      leaseText = 'lease 20 s nominal';
    }
    out += `<text x="${barX}" y="${barY + 30}" class="dm-mono" font-size="13" fill="${lockDanger ? 'var(--red)' : 'var(--mid)'}">${leaseText}</text>`;
  }

  // Saved box below lock
  const saveBoxY = 300;
  const saveBoxH = 104;
  out += `<rect x="10" y="${saveBoxY}" width="280" height="${saveBoxH}" rx="10" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.35"/>`;

  if (details) {
    out += `<text x="24" y="${saveBoxY + 25}" class="dm-sans" font-size="13" font-weight="600" fill="var(--ink)">Saved commits</text>`;
    const ackLabel = state.ack.step ? state.ack.step : 'save·check·answer';
    out += `<text x="276" y="${saveBoxY + 25}" text-anchor="end" class="dm-mono" font-size="13" fill="${state.ack.step ? 'var(--blue)' : 'var(--dim)'}">${ackLabel}</text>`;
  } else {
    out += `<text x="24" y="${saveBoxY + 25}" class="dm-sans" font-size="13" font-weight="600" fill="var(--mid)">alice saved</text>`;
  }

  const commits = state.store.commits;
  if (details) {
    const tileW = 46;
    const tileH = 26;
    const gap = 5;
    commits.forEach((c, idx) => {
      const tx = 24 + idx * (tileW + gap);
      const ty = saveBoxY + 38;
      const fill = c.compacted ? 'var(--bg)' : 'var(--blue)';
      const ink = c.compacted ? 'var(--blue)' : 'var(--on-blue)';
      out += `<g class="commit-tile">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="${fill}" stroke="var(--blue)" stroke-width="1.3"/>`;
      out += `<text x="${tx + tileW / 2}" y="${ty + 17}" text-anchor="middle" class="dm-mono" font-size="13" font-weight="600" fill="${ink}">${c.bytes}</text>`;
      if (c.restored) {
        out += `<circle class="restored-mark" cx="${tx + tileW - 4}" cy="${ty + 4}" r="3.5" fill="var(--ink)"/>`;
      }
      out += `</g>`;
    });
    const meta = state.store.snapshot
      ? `read 407, 125, 125 · snap ${state.store.snapshot.bytes} B`
      : commits.length
      ? `${commits.map((c) => c.bytes).join(', ')} B`
      : 'none yet';
    out += `<text x="20" y="${saveBoxY + 86}" class="dm-mono" font-size="12.5" fill="var(--mid)">${meta}</text>`;
  } else {
    const tileW = 36;
    const tileH = 28;
    const gap = 10;
    commits.forEach((c, idx) => {
      const tx = 24 + idx * (tileW + gap);
      const ty = saveBoxY + 46;
      const opacity = c.compacted ? '0.55' : '1';
      out += `<g class="commit-tile" opacity="${opacity}">`;
      out += `<rect x="${tx}" y="${ty}" width="${tileW}" height="${tileH}" rx="5" fill="var(--blue)"/>`;
      if (c.restored) {
        out += `<g class="restored-mark">${checkIcon(tx + tileW / 2, ty + tileH / 2)}</g>`;
      }
      out += `</g>`;
    });
  }

  return `<svg class="dm-svg dm-svg-narrow" viewBox="0 0 300 416" role="img" aria-label="${esc(details ? state.detailSentence : state.sentence)}">${out}</svg>`;
}

function renderStage(state, opts = {}) {
  return renderWide(state, opts) + renderNarrow(state, opts);
}

// Compact mini-stage for the 4-panel still storyboard (no-JS, print, reduced motion).
// viewBox 140x132 so at 320px (2x2 grid, ~136px card), 13px text renders >= 12.6 CSS px!
function renderStillPanelSvg(state) {
  const slots = [
    { id: 'a', label: 'A', x: 4, y: 6, w: 40, h: 60 },
    { id: 'b', label: 'B', x: 50, y: 6, w: 40, h: 60 },
    { id: 'c', label: 'C', x: 96, y: 6, w: 40, h: 60 },
  ];
  let out = '';

  for (const s of slots) {
    const n = state.nodes[s.id];
    const isLeading = n.status === 'leading';
    const isKilled = n.status === 'killed';
    const stroke = isKilled ? 'var(--red)' : isLeading ? 'var(--ink)' : 'var(--ring)';
    const dash = isKilled ? ' stroke-dasharray="3 3"' : '';
    out += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="7" fill="var(--sub)" stroke="${stroke}" stroke-width="${isLeading ? '1.6' : '1.2'}"${dash}/>`;

    const cx = s.x + s.w / 2;
    const cy = s.y + 34;
    if (isKilled) {
      out += `<line x1="${cx - 7}" y1="${cy + 7}" x2="${cx + 7}" y2="${cy - 7}" stroke="var(--red)" stroke-width="1.8" stroke-linecap="round"/>`;
    } else if (isLeading) {
      out += `<circle cx="${cx}" cy="${cy}" r="15" fill="var(--ink)"/>`;
      if (state.alice.activeCount !== null) {
        out += `<text x="${cx}" y="${cy + 5.5}" text-anchor="middle" class="dm-mono" font-size="15" font-weight="600" fill="var(--inv)">${state.alice.activeCount}</text>`;
      }
    } else {
      out += `<text x="${cx}" y="${s.y + 21}" text-anchor="middle" class="dm-mono" font-size="14" fill="var(--mid)">${s.label}</text>`;
    }
  }

  // Lock bar
  const lockOpen = !state.lock.node || state.lock.released || state.lock.expired;
  const lockDanger =
    !lockOpen && state.lock.epoch === 1 && state.lock.node && state.nodes[state.lock.node]?.killed;
  const lockColor = lockDanger ? 'var(--red)' : lockOpen ? 'var(--dim)' : 'var(--blue)';
  out += `<rect x="4" y="76" width="132" height="10" rx="5" fill="var(--soft)" stroke="var(--line)" stroke-width="1"/>`;
  if (!lockOpen && state.lock.fraction > 0.005) {
    const fw = Math.max(8, 132 * state.lock.fraction);
    out += `<rect x="4" y="76" width="${fw.toFixed(1)}" height="10" rx="5" fill="${lockColor}"/>`;
  }

  // Saved pieces shelf
  out += `<rect x="4" y="96" width="132" height="30" rx="7" fill="var(--sub)" stroke="var(--ring)" stroke-width="1.2"/>`;
  state.store.commits.forEach((c, idx) => {
    const tx = 12 + idx * 24;
    const ty = 103;
    out += `<rect x="${tx}" y="${ty}" width="18" height="16" rx="3.5" fill="var(--blue)" opacity="${c.compacted ? '0.55' : '1'}"/>`;
  });

  return `<svg class="dm-still-svg" viewBox="0 0 140 132" aria-hidden="true">${out}</svg>`;
}


// Player and mount() implementation for "The disappearing machine".
// Pure projection: playing and jumping call the exact same renderMoment(index).



const silence = (recording) => `${(recording.signalToFirstAnswerMs / 1000).toFixed(recording.signalToFirstAnswerMs < 1000 ? 2 : 0)} s`;

function renderStoryboardHtml(recording) {
  const [from, to] = [recording.leader.before.node, recording.leader.after.node].map((n) => n.toUpperCase());
  const indices = storyboardIndices(recording);
  const isCrash = recording.experiment === 'crash';
  const labels = isCrash
    ? [
        ['1. Running', `Process ${from} runs alice at 3. Three saved pieces are on the shelf.`],
        ['2. Killed, lock holds', `${from} is gone, the pieces are still there. First the lock must run out.`],
        ['3. Taken over', `After ${silence(recording)}, process ${to} reads the pieces and answers 3.`],
        ['4. Continues', `Process ${to} answers 4 and saves a fourth piece.`],
      ]
    : [
        ['1. Running', `Process ${from} runs alice at 3. Three saved pieces are on the shelf.`],
        ['2. Lock handed back', `Asked to stop, process ${from} hands the lock back at once.`],
        ['3. Taken over', `After ${silence(recording)}, process ${to} reads the pieces and answers 3.`],
        ['4. Continues', `Process ${to} answers 4 and saves a fourth piece.`],
      ];

  const cards = indices
    .map((idx, i) => {
      const s = deriveState(recording, idx);
      const [title, desc] = labels[i];
      return `<figure class="dm-still-card">
        ${renderStillPanelSvg(s)}
        <figcaption class="dm-still-cap"><strong>${esc(title)}</strong>${esc(desc)}</figcaption>
      </figure>`;
    })
    .join('');

  return `<div class="dm-still-grid">${cards}</div>`;
}

function formatMomentDetail(m) {
  switch (m.kind) {
    case 'ask': return m.what;
    case 'answer': return `count=${m.count}`;
    case 'noAnswer': return m.error;
    case 'savesCommit':
    case 'restores':
    case 'savesSnapshot': return `${m.bytes} B`;
    case 'leads':
    case 'claims':
    case 'released': return `epoch ${m.epoch}`;
    case 'signal': return m.signal;
    case 'exit': return m.signal || `code ${m.code}`;
    default: return '';
  }
}

function renderLedgerHtml(state) {
  const rec = state.lock;
  const epochStr = rec.epoch === 2 ? '1 → 2' : rec.epoch === 1 ? '1' : '0';
  const holder = rec.node && !rec.released && !rec.expired ? rec.node.toUpperCase() : 'none';
  const leaseStr = rec.released
    ? `released (old expiry ${rec.expiresMs} ms)`
    : rec.expired
    ? `expired at ${rec.expiresMs} ms`
    : rec.epoch === 1 && rec.node
    ? `${(rec.remainingMs / 1000).toFixed(2)} s left of ${(rec.expiresMs / 1000).toFixed(3)} s`
    : rec.epoch >= 2
    ? '20 s nominal (epoch 2)'
    : 'none';

  const savedBytes = state.store.commits.map((c) => `${c.bytes} B`).join(', ') || 'none';
  const restoredBytes =
    state.store.restoredCount > 0
      ? state.store.commits
          .slice(0, state.store.restoredCount)
          .map((c) => `${c.bytes} B`)
          .join(', ')
      : 'none yet';
  const snapStr = state.store.snapshot ? `${state.store.snapshot.bytes} B` : 'none';

  const ack = state.ack.chain;
  const ackLine = ack
    ? [
        `save ${ack.save ? `${ack.save.bytes} B @ ${ack.save.tMs} ms` : '—'}`,
        `check ${ack.check ? `${ack.check.node.toUpperCase()} @ ${ack.check.tMs} ms` : '—'}`,
        `answer ${ack.answer ? `count=${ack.answer.count} @ ${ack.answer.tMs} ms` : '—'}`,
      ].join(' → ')
    : 'save → check → answer';

  return `
    <div><strong>Leader record:</strong> ${esc(holder)} · epoch ${esc(epochStr)}</div>
    <div><strong>Lease:</strong> ${esc(leaseStr)}</div>
    <div><strong>Saved / read back:</strong> ${esc(savedBytes)} / ${esc(restoredBytes)} · snap ${esc(snapStr)}</div>
    <div><strong>Write order:</strong> <span class="dm-mono">${esc(ackLine)}</span></div>
  `;
}

let styleRefCount = 0;

function retainStyle(cssText) {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('dm-machine-styles');
  if (!el) {
    el = document.createElement('style');
    el.id = 'dm-machine-styles';
    el.textContent = cssText;
    document.head.appendChild(el);
  }
  styleRefCount++;
}

function releaseStyle() {
  if (typeof document === 'undefined') return;
  styleRefCount = Math.max(0, styleRefCount - 1);
  if (styleRefCount === 0) {
    const el = document.getElementById('dm-machine-styles');
    if (el) el.remove();
  }
}

function createMount(RECORDINGS, CSS_TEXT) {
  return function mount(host, options = {}) {
    if (!host) throw new Error('mount(host) requires a host element');
    retainStyle(CSS_TEXT);

    const mql =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let reducedMotion =
      typeof options.reducedMotion === 'boolean'
        ? options.reducedMotion
        : Boolean(mql && mql.matches);
    const onStatus = typeof options.onStatus === 'function' ? options.onStatus : null;

    const timelines = {
      crash: buildTimeline(RECORDINGS.crash),
      handover: buildTimeline(RECORDINGS.handover),
    };

    let mode = 'crash';
    let details = false;
    let showingStill = reducedMotion;
    let index = 0;
    let playMs = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    let destroyed = false;
    let lastRenderedKey = '';
    let lastAnnounced = '';

    host.innerHTML = `
      <div class="dm-root" data-dm-root>
        <div class="dm-still" data-dm-still ${showingStill ? '' : 'hidden'}>
          <div data-dm-still-body>${renderStoryboardHtml(RECORDINGS.crash)}</div>
          <div class="dm-still-bar">
            <button type="button" class="dm-pill-btn" data-dm-open-player>Open interactive replay</button>
          </div>
        </div>
        <div class="dm-interactive" data-dm-interactive ${showingStill ? 'hidden' : ''}>
          <div class="dm-top">
            <div class="dm-switch" role="group" aria-label="Recording">
              <button type="button" class="dm-mode-btn" data-dm-mode="crash" aria-pressed="true">
                Killed <span class="dm-mode-time dm-mono">${silence(RECORDINGS.crash)}</span>
              </button>
              <button type="button" class="dm-mode-btn" data-dm-mode="handover" aria-pressed="false">
                Asked to stop <span class="dm-mode-time dm-mono">${silence(RECORDINGS.handover)}</span>
              </button>
            </div>
            <div class="dm-top-actions">
              <button type="button" class="dm-pill-btn" data-dm-details aria-pressed="false">Details</button>
            </div>
          </div>
          <div class="dm-workspace">
            <div class="dm-main">
              <div class="dm-stage" data-dm-stage></div>
              <p class="dm-sentence" data-dm-sentence aria-live="polite" aria-atomic="true"></p>
              <div class="dm-controls">
                <button type="button" class="dm-play-btn" data-dm-play aria-label="Play">Play</button>
                <button type="button" class="dm-step-btn" data-dm-prev aria-label="Previous moment">‹</button>
                <button type="button" class="dm-step-btn" data-dm-next aria-label="Next moment">›</button>
                <div class="dm-scrub-wrap">
                  <input type="range" class="dm-scrub" data-dm-scrub min="0" max="1000" value="0" aria-label="Timeline position">
                </div>
                <span class="dm-clock dm-mono" data-dm-clock>0 ms</span>
              </div>
              <p class="dm-timing-note" data-dm-timing></p>
            </div>
            <aside class="dm-inspector" data-dm-inspector hidden aria-label="Recorded moments">
              <div class="dm-inspector-head">
                <span>Recorded moments</span>
                <span class="dm-inspector-meta dm-mono" data-dm-moment-count></span>
              </div>
              <div class="dm-ledger" data-dm-ledger></div>
              <div class="dm-moments" data-dm-moments role="list"></div>
            </aside>
          </div>
        </div>
        <p class="dm-foot">Recorded on 30 December 2026 with workerd 1.20261227.1: three processes and a test store on one computer, not three machines. Independent of Cloudflare.</p>
      </div>
    `;

    const q = (sel) => host.querySelector(sel);
    const rootEl = q('[data-dm-root]');
    const stillEl = q('[data-dm-still]');
    const stillBodyEl = q('[data-dm-still-body]');
    const openPlayerBtn = q('[data-dm-open-player]');
    const interactiveEl = q('[data-dm-interactive]');
    const modeBtns = [...host.querySelectorAll('[data-dm-mode]')];
    const detailsBtn = q('[data-dm-details]');
    const stageEl = q('[data-dm-stage]');
    const sentenceEl = q('[data-dm-sentence]');
    const playBtn = q('[data-dm-play]');
    const prevBtn = q('[data-dm-prev]');
    const nextBtn = q('[data-dm-next]');
    const scrubEl = q('[data-dm-scrub]');
    const clockEl = q('[data-dm-clock]');
    const timingEl = q('[data-dm-timing]');
    const inspectorEl = q('[data-dm-inspector]');
    const momentCountEl = q('[data-dm-moment-count]');
    const ledgerEl = q('[data-dm-ledger]');
    const momentsEl = q('[data-dm-moments]');

    let momentButtons = [];

    function currentRecording() {
      return RECORDINGS[mode];
    }

    function currentTimeline() {
      return timelines[mode];
    }

    function buildMomentsList() {
      const rec = currentRecording();
      momentCountEl.textContent = `${rec.moments.length} moments`;
      const frag = document.createDocumentFragment();
      momentButtons = rec.moments.map((m, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'dm-moment-row dm-mono' +
          (m.kind === 'noAnswer' || m.kind === 'signal' || (m.kind === 'exit' && m.signal)
            ? ' is-red'
            : '');
        btn.dataset.index = String(i);
        btn.innerHTML = `<span>${m.tMs}ms</span><span>${esc(m.kind)}</span><span>${esc(m.node.toUpperCase())}</span><span class="dm-moment-detail">${esc(formatMomentDetail(m))}</span>`;
        frag.appendChild(btn);
        return btn;
      });
      momentsEl.innerHTML = '';
      momentsEl.appendChild(frag);
    }

    function updateTimingNote() {
      const tl = currentTimeline();
      if (mode === 'crash') {
        timingEl.textContent = `In reality nobody answered for ${silence(RECORDINGS.crash)}. Shown faster here.`;
      } else {
        timingEl.textContent = `In reality nobody answered for ${silence(RECORDINGS.handover)}. Shown slower here.`;
      }
    }

    function renderMoment(nextIndex, { scrollList = true } = {}) {
      const rec = currentRecording();
      const tl = currentTimeline();
      const clamped = Math.max(0, Math.min(rec.moments.length - 1, nextIndex));
      index = clamped;

      const state = deriveState(rec, index);
      const renderKey = `${mode}:${index}:${details ? 1 : 0}`;
      if (renderKey !== lastRenderedKey) {
        lastRenderedKey = renderKey;
        stageEl.innerHTML = renderStage(state, { details });
        const line = details ? state.detailSentence : state.sentence;
        sentenceEl.textContent = line;
        clockEl.textContent = formatClock(state.tMs);
        scrubEl.max = String(tl.totalPlayMs);
        scrubEl.value = String(tl.playTimes[index]);
        scrubEl.setAttribute('aria-valuetext', `${formatClock(state.tMs)}, ${line}`);

        if (details) {
          ledgerEl.innerHTML = renderLedgerHtml(state);
          for (let i = 0; i < momentButtons.length; i++) {
            momentButtons[i].classList.toggle('is-active', i === index);
          }
          if (scrollList && momentButtons[index]) {
            const row = momentButtons[index];
            const top = row.offsetTop - momentsEl.clientHeight / 2 + row.offsetHeight / 2;
            momentsEl.scrollTop = Math.max(0, top);
          }
        }

        if (line !== lastAnnounced) {
          lastAnnounced = line;
          if (onStatus) onStatus(line, state);
        }
      }
      return state;
    }

    function syncPlayButton() {
      playBtn.textContent = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function pause() {
      playing = false;
      stopRaf();
      syncPlayButton();
    }

    function tick(now) {
      if (destroyed || !playing) return;
      rafId = 0;
      const dt = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      const tl = currentTimeline();
      playMs = Math.min(tl.totalPlayMs, playMs + dt);
      const nextIdx = momentIndexAtPlayTime(tl, playMs);
      renderMoment(nextIdx);
      if (playMs >= tl.totalPlayMs) {
        playing = false;
        syncPlayButton();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (destroyed) return;
      if (showingStill) {
        showingStill = false;
        stillEl.hidden = true;
        interactiveEl.hidden = false;
      }
      const tl = currentTimeline();
      if (playMs >= tl.totalPlayMs || index >= currentRecording().moments.length - 1) {
        playMs = 0;
        renderMoment(0);
      } else {
        playMs = tl.playTimes[index];
      }
      playing = true;
      syncPlayButton();
      lastTs = performance.now();
      stopRaf();
      rafId = requestAnimationFrame(tick);
    }

    function showFinal() {
      if (destroyed) return;
      pause();
      if (showingStill) {
        showingStill = false;
        stillEl.hidden = true;
        interactiveEl.hidden = false;
      }
      const rec = currentRecording();
      const tl = currentTimeline();
      playMs = tl.totalPlayMs;
      renderMoment(rec.moments.length - 1);
    }

    function jumpTo(nextIdx) {
      pause();
      const rec = currentRecording();
      const tl = currentTimeline();
      const clamped = Math.max(0, Math.min(rec.moments.length - 1, nextIdx));
      playMs = tl.playTimes[clamped];
      renderMoment(clamped);
    }

    function setMode(nextMode) {
      if (nextMode !== 'crash' && nextMode !== 'handover') return;
      if (nextMode === mode) return;
      pause();
      mode = nextMode;
      playMs = 0;
      index = 0;
      lastRenderedKey = '';
      for (const b of modeBtns) {
        b.setAttribute('aria-pressed', String(b.dataset.dmMode === mode));
      }
      stillBodyEl.innerHTML = renderStoryboardHtml(currentRecording());
      updateTimingNote();
      buildMomentsList();
      renderMoment(0);
      if (!reducedMotion) play(); // Otherwise the quick answer of a polite stop is easily missed.
    }

    function setDetails(nextDetails) {
      details = Boolean(nextDetails);
      detailsBtn.setAttribute('aria-pressed', String(details));
      inspectorEl.hidden = !details;
      lastRenderedKey = '';
      renderMoment(index);
    }

    // Event handlers
    const onPlayClick = () => (playing ? pause() : play());
    const onPrevClick = () => jumpTo(index - 1);
    const onNextClick = () => jumpTo(index + 1);
    const onDetailsClick = () => setDetails(!details);
    const onOpenPlayer = () => {
      showingStill = false;
      stillEl.hidden = true;
      interactiveEl.hidden = false;
      renderMoment(index);
    };
    const onModeClick = (e) => setMode(e.currentTarget.dataset.dmMode);
    const onScrubInput = () => {
      pause();
      const tl = currentTimeline();
      playMs = Number(scrubEl.value);
      const nextIdx = momentIndexAtPlayTime(tl, playMs);
      renderMoment(nextIdx);
    };
    const onScrubKeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        jumpTo(index - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        jumpTo(index + 1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        jumpTo(index + 10);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        jumpTo(index - 10);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpTo(currentRecording().moments.length - 1);
      }
    };
    const onMomentsClick = (e) => {
      const btn = e.target.closest('.dm-moment-row');
      if (!btn) return;
      jumpTo(Number(btn.dataset.index));
    };
    const onRootKeydown = (e) => {
      if (e.key === ' ' && e.target === scrubEl) {
        e.preventDefault();
        playing ? pause() : play();
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden && playing) pause();
    };

    playBtn.addEventListener('click', onPlayClick);
    prevBtn.addEventListener('click', onPrevClick);
    nextBtn.addEventListener('click', onNextClick);
    detailsBtn.addEventListener('click', onDetailsClick);
    openPlayerBtn.addEventListener('click', onOpenPlayer);
    for (const b of modeBtns) b.addEventListener('click', onModeClick);
    scrubEl.addEventListener('input', onScrubInput);
    scrubEl.addEventListener('keydown', onScrubKeydown);
    momentsEl.addEventListener('click', onMomentsClick);
    rootEl.addEventListener('keydown', onRootKeydown);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Initial render
    updateTimingNote();
    buildMomentsList();
    renderMoment(0);

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stopRaf();
      playBtn.removeEventListener('click', onPlayClick);
      prevBtn.removeEventListener('click', onPrevClick);
      nextBtn.removeEventListener('click', onNextClick);
      detailsBtn.removeEventListener('click', onDetailsClick);
      openPlayerBtn.removeEventListener('click', onOpenPlayer);
      for (const b of modeBtns) b.removeEventListener('click', onModeClick);
      scrubEl.removeEventListener('input', onScrubInput);
      scrubEl.removeEventListener('keydown', onScrubKeydown);
      momentsEl.removeEventListener('click', onMomentsClick);
      rootEl.removeEventListener('keydown', onRootKeydown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      host.innerHTML = '';
      releaseStyle();
    }

    function getState() {
      const s = deriveState(currentRecording(), index);
      return {
        mode,
        index,
        totalMoments: s.totalMoments,
        tMs: s.tMs,
        playing,
        details,
        showingStill,
        count: s.alice.count,
        epoch: s.alice.epoch,
        phase: s.phase,
        sentence: details ? s.detailSentence : s.sentence,
      };
    }

    return {
      play,
      pause,
      showFinal,
      destroy,
      getState,
    };
  };
}


export const mount = createMount(RECORDINGS, CSS_TEXT);
export {
  RECORDINGS,
  NODES,
  deriveState,
  buildTimeline,
  momentIndexAtPlayTime,
  renderStage,
  renderStillPanelSvg,
  storyboardIndices,
  renderStoryboardHtml,
  keyPoints,
  formatClock,
};
