import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {VoiceControls} from '../../desktop/frontend/voice-controls.jsx';
window.voiceCalls=[];
const transport=name=>{window.voiceCalls.push(name);return new Promise((resolve,reject)=>{window.voiceResolve=resolve;window.voiceReject=reject;});};
flushSync(()=>createRoot(document.getElementById('root')).render(<VoiceControls transport={transport}/>));
