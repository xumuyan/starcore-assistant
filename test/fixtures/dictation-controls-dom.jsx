import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {DictationControls} from '../../desktop/frontend/dictation-controls.jsx';
import {initialDictationView,reduceDictationView} from '../../desktop/frontend/dictation-view.mjs';
function Fixture(){
 const [view,setView]=useState(initialDictationView);
 window.fixtureEvent=e=>flushSync(()=>setView(v=>reduceDictationView(v,e)));
 return <DictationControls view={view} state={{phase:'ready'}} resultRef={()=>{}}
 configure={enabled=>window.fixtureEvent({type:'state',name:enabled?'dictation-enabled':'dictation-disabled'})}
 prepare={id=>{window.fixtureID=id;window.fixtureEvent({type:'dictationReady',id});}}
 stop={()=>{}} onPreparedIntent={id=>{flushSync(()=>setView(v=>({...v,id,phase:'preparing'})));}}
 onStopIntent={()=>{}} />;
}
flushSync(()=>createRoot(document.getElementById('root')).render(<Fixture/>));
