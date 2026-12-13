/* Message window: a window in the middle of the dimmed page with a title, a short message and
   buttons after its Close, opened with openMessageWindow() from anywhere; it stays until it is
   closed. Used to confirm an import and Clear saved data. Its look: css/messageWindow.css. */
// @ts-check
import { useEffect, useRef } from 'react';
import { CloseIcon } from './icons.jsx';
import { smallStore } from './smallStore.js';

/** @typedef {{ name: string, label: string, kind: 'primary' | 'danger' | 'plain',
      onClick: () => void | Promise<void> }} MessageButton */
/** @typedef {{ title: string, paragraphs: { text: string, note?: boolean }[],
      buttons: MessageButton[], busy?: string }} Message */

/** The message shown, or null. @type {ReturnType<typeof smallStore<Message | null>>} */
const shownMessage = smallStore(/** @type {Message | null} */ (null));

/** Opens the message window. @param {Message} message */
export const openMessageWindow = message => shownMessage.set(message);
export const closeMessageWindow = () => shownMessage.set(null);
/** Shows a button as working ('Importing…') while it works: its name and its words then, or ''.
    @param {string} name @param {string} words */
export function showButtonBusy(name, words) {
  const message = shownMessage.get();
  if (message) shownMessage.set({ ...message, busy: name ? name + '\n' + words : '' });
}

export function MessageWindow() {
  const message = shownMessage.use();
  const dialog = useRef(/** @type {HTMLDialogElement | null} */ (null));
  useEffect(() => {
    if (message && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [message]);
  if (!message) return null;
  const [busyName, busyWords] = (message.busy || '').split('\n');
  return (
    <dialog
      ref={dialog}
      id="messageWindow"
      className="messageWindow"
      aria-labelledby="messageWindowTitle"
      onClose={closeMessageWindow}
    >
      <div className="messageWindowHead">
        <h3 className="messageWindowTitle" id="messageWindowTitle">
          {message.title}
        </h3>
        <button
          className="messageWindowClose"
          aria-label="Close"
          title="Close"
          onClick={closeMessageWindow}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="messageWindowBody">
        {message.paragraphs.map((paragraph, i) => (
          <p key={i} className={'messageParagraph' + (paragraph.note ? ' note' : '')}>
            {paragraph.text}
          </p>
        ))}
      </div>
      <div className="messageWindowFooter">
        <button className="messageWindowButton plain" onClick={closeMessageWindow}>
          Close
        </button>
        {message.buttons.map(button => (
          <button
            key={button.name}
            className={'messageWindowButton ' + button.kind}
            disabled={busyName === button.name}
            onClick={button.onClick}
          >
            {busyName === button.name ? busyWords : button.label}
          </button>
        ))}
      </div>
    </dialog>
  );
}
