# Roadmap

Ideas that are not planned yet.

## Shops

- **Amazon.com.tr**: not supported yet. It needs real page markup, selectors and a live layout check. The full price usually sits in a hidden `.a-offscreen` element.
- **Sahibinden**: check the live listing, search and favourites pages.
- **Akakce**: on some search pages, a second conversion shows under the title without its price. Also check the favourites page, which needs a login.
- **N11 "other sellers"**: not converted, because a conversion would break those fixed-height cards.
- **Other shops**: try the text scan on more sites to find wrong matches, such as free-shipping limits.

## Features

- A shortcut that opens the popup with the amount field ready to type in.

## Housekeeping

- Stop committing `dist/`. It is only there so people can load the extension without Node.js.
