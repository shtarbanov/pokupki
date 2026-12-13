/* Settings window: a window under the Settings button (⋯), its arrow aiming at the button, with
   the settings of settings.js: Export, Import, View, Theme and Clear saved data. Pressing a button
   closes the window first; Escape or a click elsewhere closes it. Its look:
   css/settingsWindow.css. */
// @ts-check
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { settingsSections } from './settings.js';
/** @import { Setting } from './settings.js' */

/** A row of choices, the one chosen pressed. @param {{ setting: Setting }} props */
function ChoiceRow({ setting }) {
  const value = /** @type {NonNullable<Setting['store']>} */ (setting.store).use();
  return (
    <div className="settingsRow" data-name={setting.name}>
      <div className="settingsTitle">{setting.title}</div>
      <div className="settingsChoices" role="group" aria-label={setting.title}>
        {(setting.choices || []).map(choice => (
          <button
            key={choice.value}
            type="button"
            className="settingsChoice"
            aria-pressed={choice.value === value}
            title={choice.hint || undefined}
            onClick={() => setting.change?.(choice.value)}
          >
            {choice.title}
          </button>
        ))}
      </div>
    </div>
  );
}

/** @param {{ anchor: React.RefObject<HTMLElement | null>, onClose: () => void }} props */
export function SettingsWindow({ anchor, onClose }) {
  const frame = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [place, setPlace] = useState({ left: 0, top: 0, arrow: 28 });
  // under the button, as far right as the screen allows, its arrow at the button's middle
  useLayoutEffect(() => {
    const place = () => {
      if (!anchor.current || !frame.current) return;
      const button = anchor.current.getBoundingClientRect();
      const width = frame.current.offsetWidth;
      const middle = button.left + button.width / 2;
      const left = Math.max(8, Math.min(middle - width + 28, window.innerWidth - width - 8));
      setPlace({ left, top: button.bottom + 12, arrow: middle - left });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [anchor]);
  useEffect(() => {
    /** @param {KeyboardEvent} event */
    const onKey = event => {
      if (event.key === 'Escape') onClose();
    };
    /** @param {MouseEvent} event */
    const onClick = event => {
      const target = /** @type {Node} */ (event.target);
      if (!frame.current?.contains(target) && !anchor.current?.contains(target)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [anchor, onClose]);
  return (
    <div
      ref={frame}
      id="settingsWindow"
      className="settingsWindow"
      role="dialog"
      aria-label="Settings"
      style={
        /** @type {React.CSSProperties} */ ({
          left: place.left,
          top: place.top,
          '--arrow-x': place.arrow + 'px'
        })
      }
    >
      {settingsSections().map((section, i) => (
        <section key={i} className="settingsSection">
          {section.heading && <h3 className="settingsHeading">{section.heading}</h3>}
          {section.rows.map(setting =>
            setting.kind === 'choice' ? (
              <ChoiceRow key={setting.name} setting={setting} />
            ) : (
              <div key={setting.name} className="settingsRow" data-name={setting.name}>
                <button
                  type="button"
                  className={'settingsButton ' + (setting.look || 'plain')}
                  title={setting.hint}
                  onClick={() => {
                    onClose();
                    setting.press?.();
                  }}
                >
                  {setting.title}
                </button>
              </div>
            )
          )}
        </section>
      ))}
    </div>
  );
}
