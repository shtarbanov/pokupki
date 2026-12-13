/* Colors for the modules: every color the app gives a module (each module takes its colors as
   inputs), in one place, each a theme color of css/theme.css, so a change of color is made in the
   theme and the modules follow it. */
// @ts-check
export const MODULE_COLORS = (() => {
  // what floats over the page: the Settings window, the message windows
  const floating = {
    surface: 'var(--card)',
    line: 'var(--line)',
    text: 'var(--ink)',
    mutedText: 'var(--mute)',
    hover: 'var(--bg)',
    accent: 'var(--blue)',
    shadow: '0 10px 30px rgba(10,14,30,.25)'
  };
  return {
    // the Settings window
    windowBeside: floating,
    // the message windows (Import, Clear saved data)
    windowModal: {
      ...floating,
      textOnAccent: 'var(--blueink)',
      danger: 'var(--red)',
      buttonBackground: 'var(--card)',
      footerBackground: 'var(--card)',
      backdrop: 'rgba(10,14,30,.55)'
    },
    // the Settings window's form
    fieldForm: {
      text: 'var(--ink)',
      title: 'var(--ink)',
      mutedText: 'var(--mute)',
      line: 'var(--line)',
      surface: 'var(--bg)',
      selected: 'var(--selbg)',
      accent: 'var(--blue)',
      onAccent: 'var(--blueink)',
      danger: 'var(--red)'
    }
  };
})();
