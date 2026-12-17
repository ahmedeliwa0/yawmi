/* The bar's buttons: opening and closing it, sending, the quick chips, voice, the gear panel, and forgetting a learned hour or sentence. Also the feeds page opener. */
export interface CmdActionDeps {
  CMDHITS: any;
  CMDLEARN: any;
  CMDUNDO: any;
  cmdLogAdd: any;
  cmdDrawLog: any;
  cmdNoteOnce: any;
  cmdClear: any;
  cmdClose: any;
  cmdDrawLearn: any;
  cmdGearToggle: any;
  cmdHourClear: any;
  cmdHourDel: any;
  cmdLearnDel: any;
  cmdLearnSave: any;
  cmdOpen: any;
  cmdRunPlan: any;
  cmdSend: any;
  cmdVoice: any;
  render: any;
  swap: any;
  toast: any;
  ui: any;
}

export function cmdActions(D: CmdActionDeps) {
  return {
  feedopen:function(){D.ui.page='feeds'; D.render(); window.scrollTo(0,0); D.swap()},
  cmdopen:function(){D.cmdOpen()},
  cmdclose:function(){D.cmdClose()},
  cmdclear:function(){D.cmdClear()},
  cmdstop:function(){},
  cmdsend:function(){D.cmdSend()},
  cmdchip:function(a){ var _cp=D.CMDHITS[a]; if(_cp){delete D.CMDHITS[a]; D.cmdRunPlan(_cp)}else D.cmdSend(a) },
  cmdvoice:function(){D.cmdVoice()},
  cmdgear:function(){D.cmdGearToggle()},
  cmdhourdel:function(a){D.cmdHourDel(a);D.cmdDrawLearn();D.toast('مسحت الساعة دي')},
  cmdhourclear:function(){D.cmdHourClear();D.cmdDrawLearn();D.toast('مسحت الساعات المحفوظة')},
  cmdforget:function(a){D.cmdLearnDel(a);D.cmdDrawLearn();D.toast('مسحت الجملة دي')},
  cmdforgetall:function(){D.CMDLEARN={};D.cmdLearnSave();D.cmdDrawLearn();D.toast('مسحت الجمل المتعلّمة')},
  cmdundo:function(a){
    var fn=D.CMDUNDO[a]; if(!fn) return;
    delete D.CMDUNDO[a];
    var say='تراجعت.';
    try{fn()}catch(e){}
    if(fn.say) say=fn.say;
    D.cmdLogAdd({w:'a',t:say,sys:1}); D.cmdDrawLog();
  },
  cmdnoteonce:function(a){
    var q=String(a||'').split('|');
    D.cmdLogAdd({w:'a',t:D.cmdNoteOnce({kind:'once',h:q[0],prev:q[1]}),sys:1});
    D.cmdDrawLog();
  },
  };
}
