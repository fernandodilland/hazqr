# Free QR code API

> No key, no sign-up, no usage limit. The code is drawn on the computer of whoever uses it: your data does not go through any server.

There are three ways to use it: with a link, from JavaScript or from an AI assistant. All three use the same names.

## With a link

It opens the site with the design already made, ready to download as PNG or SVG. After `#` comes the type and then each field, separated by `&`. Encode spaces and symbols as in any web address (`%20` is a space).

```
https://qr.fernandodilland.com/en/#wifi&ssid=Cafe&password=hello1234&style=ocean
```

To open it in another language, replace `/en/` with its code, such as `/fr/` or `/pt-br/`; Spanish is `/`. What comes after `#` is not sent to the server, but anyone who has the link can read it, including a Wi-Fi password.

## From JavaScript

On a web page, import the module:

```js
import { svg, png, link } from 'https://qr.fernandodilland.com/api/v1/hazqr.js';

const code = await svg({ type: 'wifi', ssid: 'Cafe', password: 'hello1234', style: 'ocean', size: 5, unit: 'cm' });
document.querySelector('#qr').innerHTML = code;
```

In Node, install the package:

```bash
npm install https://qr.fernandodilland.com/mcp.tgz
```

```js
import { writeFile } from 'node:fs/promises';
import { svg } from 'hazqr';

await writeFile('qr.svg', await svg({ url: 'https://example.com', dots: 'rounded' }));
```

Functions, all with the same options:

- `svg(options)`: the code as SVG text.
- `png(options)`: the code as a PNG Blob. Browsers only.
- `link(options, { language: 'en' })`: the link that opens that design on the site.
- `content(options)`: the text inside the code.
- `warnings(options)`: a notice when the colors would make it hard to read.

If something is missing or misspelled, they throw an error that says what to fix.

## From an AI assistant

It is an MCP server that works offline once installed. It needs Node 18 or newer. Add this to your assistant's settings:

```json
{
  "mcpServers": {
    "hazqr": {
      "command": "npx",
      "args": [
        "-y",
        "https://qr.fernandodilland.com/mcp.tgz"
      ]
    }
  }
}
```

It has two tools: `create_qr` saves the code as SVG and `qr_link` gives the link that opens it on the site.

## Types of content

`type` says what the code carries. If it is left out, it is `url`.

| type | Required | Optional |
| --- | --- | --- |
| `url` | `url` |  |
| `text` | `text` |  |
| `wifi` | `ssid` | `password`, `security`, `hidden` |
| `contact` | `first_name` | `last_name`, `phone`, `email`, `company`, `job_title`, `website` |
| `whatsapp` | `phone` | `message` |
| `phone` | `phone` |  |
| `sms` | `phone` | `message` |
| `email` | `email` | `subject`, `message` |
| `maps` | `location` |  |
| `event` | `title`, `start` | `end`, `location`, `notes` |

- `phone` in `whatsapp` includes the country code: `+1 555 010 0000`.
- `security` is `WPA` (also for WPA2 and WPA3), `WEP` or `none`. `hidden` is `true` if the network is hidden.
- `start` and `end` are in local time: `2027-01-05T10:00`.

## Look

| Option | Values | Notes |
| --- | --- | --- |
| `style` | `classic`, `terracotta`, `ocean`, `forest`, `grape` | Ready-made look; the other options adjust it |
| `dots` | `square`, `rounded`, `extra-rounded`, `dot`, `classy`, `classy-rounded`, `vertical-line` | Shape of the dots. Default: `square` |
| `corners` | `square`, `extra-rounded`, `dot` | Shape of the corners. Default: `square` |
| `color` | `#rrggbb` | Default: `#1f1a17` |
| `gradient_color` | `#rrggbb` | Adds a gradient |
| `corner_color` | `#rrggbb` | Corners in another color |
| `background` | `#rrggbb` or transparent | Default: `#ffffff` |
| `correction` | `L`, `M`, `Q`, `H` | Error correction. Default: M, or H with a logo |
| `size` | > 0 | Each side, white margin included. Default: `1024` |
| `unit` | `px`, `mm`, `cm`, `m`, `in` | From 64 to 4096 px, or from 5 mm to 10 m. Default: `px` |
| `logo` | data: URL of an image, browsers only | Image in the center. It does not work in links |
| `logo_size` | 15–35 | Percent of the width. Default: `25` |

The same list, for programs: [schema.json](https://qr.fernandodilland.com/api/v1/schema.json).

## What it does not do

There is no address like `/qr?data=…` that returns the image. That would need a server that receives your data, and this site does not have one.

The `/api/v1/` address will not change in a way that breaks what already works; if that is ever needed, there will be a separate `v2`.

## License

MIT. The code is on [GitHub](https://github.com/fernandodilland/hazqr).
