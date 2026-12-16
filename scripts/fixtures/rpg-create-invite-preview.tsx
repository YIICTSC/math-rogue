import React from 'react';
import { createRoot } from 'react-dom/client';
import InvitePreview from '../../src/rpg/createMode2/InvitePreview';
import type { LanguageMode } from '../../src/types';

const root = createRoot(document.getElementById('preview-root')!);
let joins = 0, closes = 0;

Object.assign(window,{
  renderInvitePreview(preview:unknown, languageMode:LanguageMode) {
    root.render(<InvitePreview preview={preview} languageMode={languageMode}
      onJoin={()=>{joins++;}} onClose={()=>{closes++;}}/>);
  },
  invitePreviewActions: () => ({ joins, closes }),
});
