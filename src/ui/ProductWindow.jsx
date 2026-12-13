/* Product window: Add product and Edit product. Its list, order links (a pasted shop link fills
   in the name), image link or photo (taken, chosen, pasted or dropped, made small enough to keep),
   name, notes, category (or a new one) and subcategory, and under More: rebuy every … days or
   Already bought, the Cart, more links and Delete. App draws it while it is open. */
// @ts-check
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  categoryNames,
  frequentListName,
  lists,
  newProductId,
  removeProduct,
  subcategoriesOf
} from '../core/shelf.js';
import { FREQUENT_LIST, listIdOf } from '../core/lists.js';
import { addCategory } from '../core/categoryEdits.js';
import { isoDate, today } from '../core/dates.js';
import { isImageLink, linkInText, readSharedText, safeLink } from '../core/links.js';
import { isOneOffListView } from './interfaceState.js';
import { saveProductAndSay, toast } from './Toast.jsx';
import { clipboardText, shrink } from './photos.js';
import { CartIcon, CloseIcon, PasteIcon, SaveIcon, TrashIcon } from './icons.jsx';
/** @import { Product } from '../core/shelf.js' */

/** The category pill that starts a new category. */
const NEW_CATEGORY = '__new';
const CART_HINTS = {
  on: 'In your Cart: it shows on your shopping list (the yellow Cart button). Tap to take it out.',
  off: 'Not in your Cart. Tap to add it to your shopping list (the yellow Cart button).'
};

let linksMade = 0;
/** An order link's box: its text, and a key for React. @param {string} text */
const linkBox = text => ({ key: ++linksMade, text });

/** A pill of a row of choices. @param {{ on: boolean, onClick: () => void,
      data: Record<string, string>, children: React.ReactNode }} props */
function Pill({ on, onClick, data, children }) {
  return (
    <button
      type="button"
      className="chip"
      role="radio"
      aria-checked={on}
      aria-pressed={on}
      onClick={onClick}
      {...data}
    >
      {children}
    </button>
  );
}

/** A box's text with `text` put where its cursor is, replacing what is selected.
    @param {HTMLInputElement | HTMLTextAreaElement | null} box @param {string} value @param {string} text */
function withInserted(box, value, text) {
  const start = box?.selectionStart ?? value.length,
    end = box?.selectionEnd ?? value.length;
  return value.slice(0, start) + text + value.slice(end);
}

/** The clipboard's text for a Paste button, or null (saying why). @param {HTMLElement | null} box */
async function pasted(box) {
  try {
    const text = await clipboardText();
    if (!text) toast('Clipboard is empty');
    return text || null;
  } catch {
    box?.focus();
    toast('Long-press the box and choose Paste');
    return null;
  }
}

/** @param {{ product: Product | null, listId: string, onClose: () => void }} props
    product: the product edited, null to add one (to listId, the list shown) */
export function ProductWindow({ product, listId: shownListId, onClose }) {
  const dialog = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const nameBox = useRef(/** @type {HTMLInputElement | null} */ (null));
  const notesBox = useRef(/** @type {HTMLTextAreaElement | null} */ (null));
  const newCategoryBox = useRef(/** @type {HTMLInputElement | null} */ (null));
  const linksHolder = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [listId, setListId] = useState(product ? listIdOf(product) : shownListId);
  const [category, setCategory] = useState(() => {
    const chosen = product?.cat || '';
    return categoryNames(listId).includes(chosen) ? chosen : '';
  });
  const [subcategory, setSubcategory] = useState(product?.sub || '');
  const [newCategory, setNewCategory] = useState('');
  const [name, setName] = useState(product?.name || '');
  const [nameNote, setNameNote] = useState('');
  const [notes, setNotes] = useState(product?.notes || '');
  const [links, setLinks] = useState(() =>
    (product?.links?.length ? product.links : [{ u: '' }]).map(link => linkBox(link.u))
  );
  const [photo, setPhoto] = useState(product?.photo || null);
  const [imageLink, setImageLink] = useState(
    isImageLink(product?.photo) ? product?.photo || '' : ''
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const [failedPhoto, setFailedPhoto] = useState('');
  const [dropping, setDropping] = useState(false);
  const [rebuyDays, setRebuyDays] = useState(product?.every ? String(product.every) : '');
  const [bought, setBought] = useState(!!product?.done);
  const [inCart, setInCart] = useState(!!product?.low);
  const [cartHint, setCartHint] = useState(false);
  const [moreOpen, setMoreOpen] = useState(
    !!(product && (product.every || product.low || (product.links || []).length > 1))
  );
  const [saving, setSaving] = useState(false);
  const hintTimer = useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));

  const categories = categoryNames(listId);
  const subcategories =
    category && category !== NEW_CATEGORY ? subcategoriesOf(listId, category) : [];
  const chosenSubcategory = subcategories.includes(subcategory) ? subcategory : '';

  // the notes box as tall as its text, up to 160 pixels
  const growNotes = () => {
    const box = notesBox.current;
    if (!box) return;
    box.style.height = '46px';
    if (box.scrollHeight > box.clientHeight + 1)
      box.style.height = Math.min(box.scrollHeight + 2, 160) + 'px';
    box.style.overflowY = box.scrollHeight > 160 ? 'auto' : 'hidden';
  };
  useLayoutEffect(growNotes, [notes]);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    growNotes();
    if (!product) setTimeout(() => linksHolder.current?.querySelector('input')?.focus(), 50);
    return () => clearTimeout(hintTimer.current);
  }, [product]);

  const close = () => dialog.current?.close();

  /** Puts the product on a list, keeping its category if the list has it. @param {string} id */
  function chooseList(id) {
    if (id === listId) return;
    setListId(id);
    if (category === NEW_CATEGORY || !categoryNames(id).includes(category)) setCategory('');
  }

  /** Keeps only the link of a link box's shared text, and fills in the name from it when the name
      is empty. @param {number} key @param {string} text */
  function readLinkBox(key, text) {
    const shared = readSharedText(text);
    if (!shared) return;
    if (text.trim() !== shared.link)
      setLinks(boxes => boxes.map(box => (box.key === key ? { ...box, text: shared.link } : box)));
    if (shared.name && !name.trim()) {
      setName(shared.name);
      setNameNote('Name filled in from the link. Check it, then add a photo if you like.');
    }
  }

  /** @param {number} key @param {string} text */
  const setLinkText = (key, text) =>
    setLinks(boxes => boxes.map(box => (box.key === key ? { ...box, text } : box)));

  /** Takes the image link's box: a link becomes the photo; emptied, an image link photo goes.
      @param {string} text */
  function readImageLink(text) {
    const inText = linkInText(text);
    const link = inText ? safeLink(inText.link) : '';
    if (link) {
      setImageLink(link);
      setPhoto(link);
    } else if (isImageLink(photo)) setPhoto(null);
  }

  /** Makes an image file the photo. @param {Blob} file @param {string} [said] said once added */
  async function takePhotoFile(file, said) {
    setPhotoBusy(true);
    try {
      setPhoto(await shrink(file));
      setImageLink('');
      if (said) toast(said);
    } catch {
      toast('Couldn’t read that image. Try another one.');
    }
    setPhotoBusy(false);
  }

  /** Saves the product as the window shows it (adding its new category to its list), then closes. */
  async function save() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      nameBox.current?.focus();
      return;
    }
    const every = parseInt(rebuyDays, 10);
    let categoryName = category;
    if (categoryName === NEW_CATEGORY) {
      categoryName = newCategory.trim();
      if (categoryName && !categoryNames(listId).includes(categoryName)) {
        try {
          await addCategory(listId, categoryName);
        } catch {}
      }
    }
    /** @type {Omit<Product, 'id'>} */
    const saved = {
      ...(typeof product?.order === 'number' ? { order: product.order } : {}),
      name: trimmedName,
      kind: listId,
      cat: categoryName,
      sub: categoryName && subcategories.length ? chosenSubcategory : '',
      notes: notes.trim(),
      links: links
        .map(box => safeLink(box.text))
        .filter(Boolean)
        .map(u => ({ u })),
      photo: photo || null,
      created: product?.created || Date.now()
    };
    if (isOneOffListView(listId))
      Object.assign(saved, {
        done: bought,
        every: null,
        low: inCart && !bought,
        last: bought ? product?.last || isoDate(today()) : null
      });
    else
      Object.assign(saved, {
        every: every > 0 ? every : null,
        last: product?.last || null,
        start: product?.start || (every > 0 ? isoDate(today()) : null),
        low: inCart
      });
    setSaving(true);
    await saveProductAndSay(
      product ? product.id : newProductId(),
      saved,
      product ? 'Saved' : `Added “${trimmedName}”`
    );
    close();
  }

  async function deleteProduct() {
    if (!product) return;
    close();
    try {
      await removeProduct(product.id);
      toast(`Deleted “${product.name}”`, product);
    } catch {
      toast('Couldn’t delete. Try again.');
    }
  }

  let photoShown;
  if (photoBusy) photoShown = <span>…</span>;
  else if (photo && photo === failedPhoto)
    photoShown = (
      <>
        🔗<span>Image link</span>
        <small>saved</small>
      </>
    );
  else if (photo)
    photoShown = (
      <img
        src={photo}
        alt="Product photo"
        referrerPolicy="no-referrer"
        onError={() => isImageLink(photo) && setFailedPhoto(photo)}
      />
    );
  else
    photoShown = (
      <>
        📷<span>Photo</span>
        <small>or paste</small>
      </>
    );

  return (
    <dialog
      ref={dialog}
      id="productWindow"
      onClose={onClose}
      onPaste={event => {
        const item = [...event.clipboardData.items].find(
          i => i.kind === 'file' && i.type.startsWith('image/')
        );
        const file = item?.getAsFile();
        if (!file) return;
        event.preventDefault();
        takePhotoFile(file, 'Photo added');
      }}
    >
      <form
        className={'f' + (isOneOffListView(listId) ? ' isMove' : '')}
        id="productForm"
        method="dialog"
        onSubmit={event => {
          event.preventDefault();
          save();
        }}
      >
        <div className="dhead">
          <h2 id="productWindowTitle">{product ? 'Edit product' : 'Add product'}</h2>
          <button
            type="button"
            className="dx"
            id="productWindowClose"
            aria-label="Cancel"
            title="Cancel"
            onClick={close}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="kindRow">
          <span className="fLabel">List:</span>
          <div className="kindPills" id="productListChoices" role="radiogroup" aria-label="List">
            {[{ id: FREQUENT_LIST, name: frequentListName() }, ...lists()].map(list => (
              <Pill
                key={list.id}
                on={list.id === listId}
                data={{ 'data-kind': list.id }}
                onClick={() => chooseList(list.id)}
              >
                {list.name}
              </Pill>
            ))}
          </div>
        </div>
        <div id="productLinks" ref={linksHolder}>
          {links.map(box => (
            <div className="linkRow" key={box.key}>
              <input
                type="text"
                inputMode="url"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck="false"
                placeholder="Product link"
                aria-label="Order link"
                value={box.text}
                onChange={event => setLinkText(box.key, event.target.value)}
                onPaste={event => {
                  const input = event.currentTarget;
                  setTimeout(() => readLinkBox(box.key, input.value), 0);
                }}
                onBlur={event => readLinkBox(box.key, event.target.value)}
              />
              <button
                type="button"
                className="pst"
                aria-label="Paste"
                onClick={async event => {
                  const input = /** @type {HTMLElement} */ (event.currentTarget.previousSibling);
                  const text = await pasted(input);
                  if (text === null) return;
                  setLinkText(box.key, text);
                  readLinkBox(box.key, text);
                }}
              >
                <PasteIcon />
                Paste
              </button>
              <button
                type="button"
                className="x"
                aria-label="Remove link"
                onClick={() =>
                  setLinks(boxes => {
                    const left = boxes.filter(b => b.key !== box.key);
                    return left.length ? left : [linkBox('')];
                  })
                }
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="linkRow imgRow">
          <input
            id="productImageLink"
            type="text"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
            placeholder="Image link"
            aria-label="Image link"
            value={imageLink}
            onChange={event => {
              setImageLink(event.target.value);
              if (!event.target.value.trim()) readImageLink('');
            }}
            onPaste={event => {
              const input = event.currentTarget;
              setTimeout(() => readImageLink(input.value), 0);
            }}
            onBlur={event => readImageLink(event.target.value)}
          />
          <button
            type="button"
            className="pst"
            aria-label="Paste"
            onClick={async event => {
              const input = /** @type {HTMLElement} */ (event.currentTarget.previousSibling);
              const text = await pasted(input);
              if (text === null) return;
              setImageLink(text);
              readImageLink(text);
            }}
          >
            <PasteIcon />
            Paste
          </button>
        </div>
        {nameNote && (
          <p className="note" id="productNameNote">
            {nameNote}
          </p>
        )}
        <div className="top2">
          <div className="ptile">
            <label
              htmlFor="productPhotoFile"
              id="productPhoto"
              className={'prev' + (dropping ? ' drop' : '')}
              onDragEnter={event => {
                event.preventDefault();
                setDropping(true);
              }}
              onDragOver={event => {
                event.preventDefault();
                setDropping(true);
              }}
              onDragLeave={() => setDropping(false)}
              onDrop={event => {
                event.preventDefault();
                setDropping(false);
                const file = [...event.dataTransfer.files].find(f => f.type.startsWith('image/'));
                if (file) takePhotoFile(file, 'Photo added');
              }}
            >
              {photoShown}
            </label>
            <input
              type="file"
              accept="image/*"
              id="productPhotoFile"
              className="vh"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) takePhotoFile(file);
              }}
            />
            {photo && (
              <button
                type="button"
                className="rm"
                id="removeProductPhoto"
                aria-label="Remove photo"
                onClick={() => {
                  setPhoto(null);
                  setImageLink('');
                }}
              >
                ×
              </button>
            )}
          </div>
          <div className="stack2">
            <div className="pRow">
              <input
                ref={nameBox}
                id="productName"
                required
                placeholder="Product name"
                aria-label="Product name"
                autoComplete="off"
                value={name}
                onChange={event => setName(event.target.value)}
              />
              <button
                type="button"
                className="pst ico"
                id="pasteProductName"
                aria-label="Paste name"
                title="Paste"
                onClick={async () => {
                  const text = await pasted(nameBox.current);
                  if (text === null) return;
                  setName(withInserted(nameBox.current, name, text));
                  nameBox.current?.focus();
                }}
              >
                <PasteIcon />
              </button>
            </div>
            <div className="pRow">
              <textarea
                ref={notesBox}
                id="productNotes"
                rows={1}
                placeholder="Notes (brand, size…)"
                aria-label="Notes"
                value={notes}
                onChange={event => setNotes(event.target.value)}
              />
              <button
                type="button"
                className="pst ico"
                id="pasteProductNotes"
                aria-label="Paste notes"
                title="Paste"
                onClick={async () => {
                  const text = await pasted(notesBox.current);
                  if (text === null) return;
                  setNotes(withInserted(notesBox.current, notes, text));
                  notesBox.current?.focus();
                }}
              >
                <PasteIcon />
              </button>
            </div>
          </div>
        </div>
        <div className="kindRow catRowL">
          <span className="fLabel">Category:</span>
          <div
            className="kindPills catp"
            id="productCategoryChoices"
            role="radiogroup"
            aria-label="Category"
          >
            {[...categories, NEW_CATEGORY].map(c => (
              <Pill
                key={c}
                on={c === category}
                data={{ 'data-cat': c }}
                onClick={() => {
                  const next = c === category ? '' : c;
                  setCategory(next);
                  setSubcategory('');
                  if (next === NEW_CATEGORY) setTimeout(() => newCategoryBox.current?.focus(), 0);
                }}
              >
                {c === NEW_CATEGORY ? '＋ New' : c}
              </Pill>
            ))}
          </div>
        </div>
        {subcategories.length > 0 && (
          <div
            className="kindPills subp"
            id="productSubcategoryChoices"
            role="radiogroup"
            aria-label="Subcategory"
          >
            {subcategories.map(s => (
              <Pill
                key={s}
                on={s === chosenSubcategory}
                data={{ 'data-sub': s }}
                onClick={() => setSubcategory(s === chosenSubcategory ? '' : s)}
              >
                {s}
              </Pill>
            ))}
          </div>
        )}
        {category === NEW_CATEGORY && (
          <input
            ref={newCategoryBox}
            id="productNewCategory"
            placeholder="New category name"
            aria-label="New category name"
            autoComplete="off"
            value={newCategory}
            onChange={event => setNewCategory(event.target.value)}
          />
        )}
        <div className="footwrap">
          <details
            id="productMore"
            open={moreOpen}
            onToggle={event => setMoreOpen(event.currentTarget.open)}
          >
            <summary>More</summary>
            <div className="moregrid">
              <div className="optrow">
                <label className="reg">
                  Rebuy every
                  <span className="unit">
                    <input
                      id="productRebuyDays"
                      type="number"
                      min="1"
                      inputMode="numeric"
                      placeholder="e.g. 30"
                      value={rebuyDays}
                      onChange={event => setRebuyDays(event.target.value)}
                    />
                    <span>days</span>
                  </span>
                </label>
                <label className="chk mov doneChk">
                  <input
                    type="checkbox"
                    id="productBought"
                    checked={bought}
                    onChange={event => setBought(event.target.checked)}
                  />{' '}
                  Already bought
                </label>
                <span className={'tipwrap' + (cartHint ? ' show' : '')}>
                  <button
                    type="button"
                    className="cartTgl"
                    id="productCartButton"
                    aria-pressed={inCart}
                    aria-label={inCart ? 'In Cart, tap to remove' : 'Add to Cart'}
                    aria-describedby="productCartHint"
                    onClick={() => {
                      setInCart(!inCart);
                      setCartHint(true);
                      clearTimeout(hintTimer.current);
                      hintTimer.current = setTimeout(() => setCartHint(false), 3000);
                    }}
                  >
                    <CartIcon mark={inCart ? 'check' : 'plus'} />
                  </button>
                  <span className="tip" id="productCartHint" role="tooltip">
                    {inCart ? CART_HINTS.on : CART_HINTS.off}
                  </span>
                </span>
              </div>
              <button
                type="button"
                className="textbtn"
                id="addProductLink"
                onClick={() => setLinks(boxes => [...boxes, linkBox('')])}
              >
                + Another order link
              </button>
              {product && (
                <button
                  type="button"
                  className="ib danger delbtn"
                  id="deleteProduct"
                  aria-label="Delete product"
                  title="Delete"
                  onClick={deleteProduct}
                >
                  <TrashIcon />
                  <span>Delete product</span>
                </button>
              )}
            </div>
          </details>
          <div className="iconbar">
            <button
              type="submit"
              className="ib pri"
              id="saveProduct"
              aria-label="Save"
              title="Save"
              disabled={saving}
            >
              <SaveIcon />
              <span>Save</span>
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
