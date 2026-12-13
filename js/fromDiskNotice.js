/* The notice the page shows when it is opened straight from disk (a file:// address): browsers do
   not load ES modules from there, so the app needs a web server. A classic script, the first the
   page runs, with nothing of the app. Its look: css/fromDiskNotice.css. */
if (location.protocol === 'file:') {
  const notice = document.createElement('div');
  notice.className = 'fromDiskNotice';
  notice.setAttribute('role', 'alert');
  notice.innerHTML =
    '<div class="fromDiskNoticeBox"><h1>Pokupki needs a web server</h1>' +
    '<p>Browsers do not run its scripts from a file opened straight from disk. In its folder, run</p>' +
    '<pre>py -m http.server 8000</pre>' +
    '<p>(<code>python3 -m http.server 8000</code> on macOS and Linux), then open ' +
    '<a href="http://localhost:8000/">http://localhost:8000/</a>. Or use it where it is published.</p></div>';
  document.body.append(notice);
}
