/* Links: a product's order links and image links (made safe, their site's name), and reading a
   product's link and name out of text shared from a shop's app ("Check out this product! Brand
   Shampoo 500ml https://…"). */
// @ts-check

/** A link's site, without www. ('link' when it is not a link). @param {string} url */
export const siteOf = url => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'link';
  }
};

/** Whether a photo is a link to a picture on another site (not a photo kept with the product).
    @param {string | null | undefined} photo */
export const isImageLink = photo => /^https?:/i.test(photo || '');

/** A link made safe to open: https:// added when missing; '' for anything but a web link.
    @param {string | null | undefined} text */
export const safeLink = text => {
  let url = String(text || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try {
    const parsed = new URL(url);
    return /^https?:$/.test(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
};

/** A link in shared text: with http(s)://, or starting www. or a shop's domain and a path. */
export const LINK_IN_TEXT =
  /(https?:\/\/[^\s<>"']+|(?:www\.|[a-z0-9-]+\.(?:com|co\.kr|kr|net|shop|store|io|co)\/)[^\s<>"']*)/i;

/** The link in a text, without the punctuation that may follow it, or null for none.
    @param {string} text */
export const linkInText = text => {
  const match = text.match(LINK_IN_TEXT);
  return match ? { found: match[0], link: match[0].replace(/[).,!]+$/, '') } : null;
};

/** A product's name from the text shared around its link (the link, shop names and phrases such
    as "check out this product" taken out), or '' when what is left is not a name.
    @param {string} text @param {string} link */
export function nameFromText(text, link) {
  const name = text
    .replace(link, ' ')
    .replace(/\[[^\]]{0,20}\]|【[^】]{0,20}】/g, ' ')
    .replace(
      /(check out (this|these)( product| item| deal)?|check (this|it) out|look at this( product)?|i found this|found on|shared from|on amazon|via [a-z]+|추천합니다|확인해보세요|구경해보세요|쿠팡에서|쿠팡|네이버 ?쇼핑|11번가|지마켓|무신사)[!.:]*/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .replace(/^[\s:\-–—|,.!]+|[\s:\-–—|,.!]+$/g, '')
    .trim();
  return name.length >= 2 && name.length <= 160 ? name : '';
}

/** A product's name from its link's path (/brand-shampoo-500ml → Brand Shampoo 500ml), or ''.
    @param {string} link */
export function nameFromLink(link) {
  try {
    const url = new URL(link);
    const parts = url.pathname
      .split('/')
      .map(part => {
        try {
          return decodeURIComponent(part);
        } catch {
          return part;
        }
      })
      .filter(
        part =>
          (/[a-zA-Z가-힣]/.test(part) &&
            /[-_+]/.test(part) &&
            !/\.(html?|php|aspx?)$/i.test(part)) ||
          /[가-힣]{2,}/.test(part)
      );
    const longest = parts.sort((a, b) => b.length - a.length)[0];
    if (!longest) return '';
    const words = longest
      .replace(/[-_+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (words.split(' ').length < 2 && !/[가-힣]/.test(words)) return '';
    return words.replace(/\b([a-z])/g, letter => letter.toUpperCase()).slice(0, 120);
  } catch {
    return '';
  }
}

/** What shared text holds: its link, and a name for the product from the text or else from the
    link ('' for none); null when it has no link. @param {string} text */
export function readSharedText(text) {
  const inText = linkInText(text);
  if (!inText) return null;
  return {
    link: inText.link,
    name: nameFromText(text, inText.found) || nameFromLink(safeLink(inText.link))
  };
}
