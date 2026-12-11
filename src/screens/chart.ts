/* The chart furniture: the rounded top of a bar, and the grid lines with their axis labels.
   Pure string building, no state. */

export function topRound(x,y,w,h,r){
  r=Math.min(r,w/2,h); if(h<=0) return '';
  return 'M'+x+' '+(y+h)+'V'+(y+r)+'Q'+x+' '+y+' '+(x+r)+' '+y+'H'+(x+w-r)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+r)+'V'+(y+h)+'Z';
}
export function frame(W,H,pt,pb,pr,pl,max,ticks,fmt){
  var ih=H-pt-pb, s='';
  ticks.forEach(function(t){
    var y=pt+ih-(t/max)*ih;
    s+='<line class="'+(t===0?'base':'gl')+'" x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'"/>'+
       '<text class="ax" x="'+(W-pr+6)+'" y="'+(y+4)+'" text-anchor="start">'+fmt(t)+'</text>';
  });
  return s;
}
