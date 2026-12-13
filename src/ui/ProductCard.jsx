/* A product's card: its photo (or generic picture, or first letter), tags (due, bought), Edit and
   Add to Cart buttons, the list it is from (in the Cart), category, name, when it was bought and
   when it is due, its order links, and in the Cart its Got it button. */
// @ts-check
import { useState } from 'react';
import { frequentListName, lists, withoutId } from '../core/shelf.js';
import { isOneOffProduct, listTexts } from '../core/lists.js';
import { daysUntilRebuy, isoDate, timeAgo, today } from '../core/dates.js';
import { isImageLink, siteOf } from '../core/links.js';
import { initialOf, pictureFor } from '../core/productPictures.js';
import { saveProduct } from '../core/shelf.js';
import { saveProductAndSay, toast } from './Toast.jsx';
import { CartIcon, EditIcon } from './icons.jsx';
/** @import { Product } from '../core/shelf.js' */

/** Marks a product bought: out of the Cart, bought today (a one-off list's: done), with Undo.
    @param {Product} product */
function gotIt(product) {
  const after = { ...withoutId(product), low: false, last: isoDate(today()) };
  if (isOneOffProduct(product)) after.done = true;
  saveProduct(product.id, after)
    .then(() => toast(`Got “${product.name}” ✓`, { ...product }))
    .catch(() => toast('Couldn’t save. Try again.'));
}

/** @param {Product} product */
const toggleCart = product =>
  saveProductAndSay(
    product.id,
    { ...withoutId(product), low: !product.low },
    product.low ? `Removed “${product.name}” from Cart` : `Added “${product.name}” to Cart`
  );

/** @param {{ product: Product, inCartView: boolean, canChange: boolean,
      onEdit: (product: Product) => void }} props */
export function ProductCard({ product, inCartView, canChange, onEdit }) {
  // an image link that does not load leaves the generic picture under it
  const [failedPhoto, setFailedPhoto] = useState('');
  const oneOff = isOneOffProduct(product);
  const daysLeft = oneOff ? null : daysUntilRebuy(product);
  const due = daysLeft !== null && daysLeft <= 0;
  const dueText = daysLeft === 0 ? 'Due today' : 'Overdue';
  const meta = oneOff
    ? []
    : [
        due && (
          <span className="duet" key="due">
            {dueText}
          </span>
        ),
        product.last && 'Bought ' + timeAgo(product.last),
        daysLeft !== null && daysLeft > 0 && `next in ${daysLeft} day${daysLeft > 1 ? 's' : ''}`
      ].filter(Boolean);
  const picture = pictureFor(product);
  const photo = product.photo;
  const linked = isImageLink(photo);
  const edit = () => {
    if (canChange) onEdit(product);
  };
  return (
    <article className={'card' + (oneOff && product.done ? ' done' : '')} data-id={product.id}>
      <div className="phwrap">
        <button
          className={'ph' + (photo && !linked ? '' : ' g-' + (picture ? picture.group : 'none'))}
          data-act="edit"
          aria-label={'Edit ' + product.name}
          onClick={edit}
        >
          {photo &&
            photo !== failedPhoto &&
            (linked ? (
              <img
                src={photo}
                alt=""
                loading="lazy"
                className="rem"
                referrerPolicy="no-referrer"
                onError={() => setFailedPhoto(photo)}
              />
            ) : (
              <img src={photo} alt="" loading="lazy" />
            ))}
          {(!photo || linked) && (
            <span className={(picture ? 'emo' : '') + ' fb'}>
              {picture ? (
                <img src={`img/${picture.file}.webp`} alt="" loading="lazy" draggable="false" />
              ) : (
                initialOf(product)
              )}
            </span>
          )}
        </button>
        <div className="tagline">
          {oneOff
            ? product.done && <span className="pill ok">✓ Bought</span>
            : due && <span className="pill due">{dueText}</span>}
        </div>
        {canChange && (
          <button
            className="ov ov-edit"
            data-act="edit"
            aria-label="Edit"
            title="Edit"
            onClick={edit}
          >
            <EditIcon />
          </button>
        )}
        {canChange && !inCartView && !product.done && (
          <button
            className="ov ov-cart"
            data-act="low"
            aria-pressed={!!product.low}
            aria-label={product.low ? 'In Cart, tap to remove' : 'Add to Cart'}
            title={product.low ? 'In your Cart. Tap to remove' : 'Add to Cart'}
            onClick={() => toggleCart(product)}
          >
            <CartIcon mark={product.low ? 'check' : 'plus'} />
          </button>
        )}
      </div>
      <div className="body">
        {inCartView && (
          <div className="from">
            {oneOff
              ? listTexts(lists(), /** @type {string} */ (product.kind)).name
              : frequentListName()}
          </div>
        )}
        {product.cat && (
          <div className="cat">
            {product.cat}
            {product.sub ? ' · ' + product.sub : ''}
          </div>
        )}
        <div className="name">{product.name}</div>
        {meta.length > 0 && (
          <div className="meta">{meta.flatMap((part, i) => (i ? [' · ', part] : [part]))}</div>
        )}
        {!!product.links?.length && !(oneOff && product.done) && (
          <div className="links">
            {product.links.map((link, i) => (
              <a key={i} href={link.u} target="_blank" rel="noopener noreferrer">
                Order at {siteOf(link.u)} ↗
              </a>
            ))}
          </div>
        )}
      </div>
      {canChange && inCartView && (
        <div className="acts">
          <button className="btn pri got" data-act="got" onClick={() => gotIt(product)}>
            ✓ Got it
          </button>
        </div>
      )}
    </article>
  );
}
