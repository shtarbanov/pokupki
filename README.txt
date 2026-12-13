Pokupki - your list of things you buy regularly

What's in this folder
  index.html                the whole app (HTML, CSS and JavaScript in one file)
  img/                      generic product pictures, used when a product has no photo
  THIRD-PARTY-NOTICES.txt   licences for the parts not written for this app

Running it
  Keep index.html and the img folder together.
  Open index.html in a browser, or upload the whole folder to any static host
  (Firebase Hosting, Netlify, GitHub Pages...).

Saving and sync
  Outside Claude, the app saves in the browser of each device only
  ("Saving on this device only"). Nothing syncs between phone and computer
  until it's connected to Firebase.
  To move data: menu (...) > Export on one device, then Import on the other.
  To start afresh: menu (...) > Clear saved data. It deletes what the app keeps
  in this browser (products too, when saving on this device only).

Internet needed for
  Drag-to-reorder (SortableJS loads from cdnjs.cloudflare.com).
  Image links (pictures load from the shop's server).
