(function(){
  var FIXED = new Date('2026-12-10T20:00:00+02:00').getTime();
  var RealDate = Date;
  function D(a,b,c,d,e,f,g){
    if (!(this instanceof D)) return new RealDate(FIXED).toString();
    if (arguments.length===0) return new RealDate(FIXED);
    if (arguments.length===1) return new RealDate(a);
    return new RealDate(a,b===undefined?0:b,c===undefined?1:c,d===undefined?0:d,e||0,f||0,g||0);
  }
  D.prototype = RealDate.prototype;
  D.now = function(){ return FIXED };
  D.parse = RealDate.parse; D.UTC = RealDate.UTC;
  window.Date = D;
  var seed = 42;
  Math.random = function(){ seed = (seed*1103515245 + 12345) % 2147483648; return seed / 2147483648 };
})();
