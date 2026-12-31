# Design

## Direction: Film colour

The app itself is neutral, white or near-black with the system's theme. Each film floods its own area with a colour from its poster: a panel on the home page, the whole of the film page, the room when the lights go down.

- One typeface in one weight range, very large and tight. Size makes the hierarchy, not decoration.
- Large rounded panels hold a picture with a smaller radius. No shadows, borders or gradients around content.
- The home page opens with three titles: tall panels side by side on a desktop, a deck to swipe on a phone. Below, each section has a form that suits its content (strip, ranking, large type for genres) instead of repeating one row.
- Lists are grids of cards, each in its own poster's colours. The page around them stays neutral, filters included.
- A film without a poster has no placeholder on its own page; the title takes the space. In lists it shows an empty screen in a beam of light.

## Idea

A cinema with its lights on. The interface is the room: useful, calm, neutral. Films and shows bring the colour. When you choose one for tonight, the lights go down.

It should not look like Netflix (rows of carousels on black) or Letterboxd (a dense green and orange grid).

## Lights down

The signature moment, used when a film is chosen in Tonight or matched in a room.

1. Everything except the chosen film dims.
2. Its backdrop opens up and the colours of its poster fill the room.
3. The essentials remain: title, where to watch, when it ends.

About two seconds, can be skipped, never blocks input. With reduced motion it is a plain fade to the end state. In a room all phones start together, on the server's message.

## Layout

- Phone first: rooms and Tonight are used from the sofa, with one hand.
- Posters keep 2:3 and backdrops 16:9, except where the poster is a panel's picture: home page, and the film page on a phone. Space is reserved before the image loads.
- On ultrawide screens the content stops growing; only the backdrop continues.
- Text over an image always sits on a scrim that guarantees contrast.

Text keeps its place while the font loads: the page asks for the font at once, and the fallback is Arial in the font's measures (`src/styles.css`).

## Motion

- Motion explains where something came from or went. The picture that was clicked, a poster or a portrait, travels to the page it opens.
- Scrolling moves things into place: cards rise as they enter, cards at the edge of a row step back, the name closes the page. This only moves and scales, never hides text, and is bound to the scrollbar, so it stops when the reader stops. Pictures themselves are not cut or uncovered.
- What appears by an action (rating and diary after "Seen") unfolds below the button. Nothing the reader is looking at may jump.
- 150 to 250 ms for interface feedback, and faster out than in; only lights down takes longer.
- CSS and View Transitions first, a library only if they fall short.

## Components

One of each, in `src/components`, used everywhere:

| Part | Notes |
| --- | --- |
| Header | Stays on top from 640 px and takes the colours of the page. On a phone the links are at the bottom, within reach of the thumb. |
| Command palette | Ctrl K, Cmd K or `/`. Pages, settings, the own library and everything TMDB finds. |
| `Select`, `TimeSelect`, `DatePicker` | Our own lists instead of the browser's. More than 12 options get a field to filter them. With several values, a `Select` stays open while choosing, and its button names two and counts the rest. |
| `SearchField`, `field` | Every place to type looks the same. |
| `Modal` | A dialog in the middle of the screen, a sheet from the bottom on a phone. |
| `Scroller` | A row that goes off the screen: arrows and dragging with a mouse, swiping with a finger, arrow keys on the keyboard. |
| `EndlessGrid` | Loads the next page before the end is reached, holds only the rows near the screen and returns to its place. A button takes over after ten pages and after a failure. |

Icons are Lucide, always beside a word unless the button has a name for screen readers. Scrollbars take the colours of what they scroll.

## States

Every view has a loading, empty, partial and error state, designed with the view. Skeletons have the shape of the content. Empty states offer the next action.

Pages without content are designed like the page of a film, each with a poster and colours of its own (`message-art.tsx`): a countdown stuck on 404, a burned frame for an error, a test card without a connection, a closed curtain for a room that is over.

## Seasons

A festival gets one panel on the home page with colours of its own, checked for contrast like a poster's, and a scene drawn like the pages without content: flat, one source of light. Signs of the season drift slowly behind the text; without motion they hang still. Outside the home page only the logo changes. The rest of the app stays as it is.

## World map and year in review

The two pages that show a whole library let its colours do the work. On the map, land not seen yet stays grey and each country seen takes the colour of its best film. A page of the year has one figure as large as the screen allows and up to three posters like a hand of cards; the first poster colours the page. The shared picture follows the same layout.

## Accessibility

- Contrast of at least 4.5:1 for text, poster colours included: colours are adjusted until they pass.
- Everything works with a keyboard, focus is visible, targets are at least 44 px on touch screens.
- Posters that link to a film use its title as the name. Decorative backdrops are hidden from screen readers.
- Room changes (someone joined, a match) are announced politely.
- Colour is never the only signal.

## Tone

Short and plain, a little warm. "Ends at 22:48." "Nothing under 90 minutes on your services. Add half an hour?"

## Tokens

Defined in `src/styles.css`.

| Token | Value | Use |
| --- | --- | --- |
| Typeface | Familjen Grotesk, self-hosted | Everything |
| `ground`, `ground-ink` | White and near-black, swapped in the dark theme | The app around the films |
| `film` | The poster's most vivid colour, lightness limited | A film's area |
| `film-ink` | Very light or very dark tint of `film`, at least 4.5:1 on it | Text and buttons on `film` |
| `film-deep` | Very dark shade of `film`, with white text | Lower part of the film page, lights down |
| `rounded-panel`, `rounded-art`, `rounded-button` | 30, 20 and 18 px | Panels, pictures in them, buttons |
| `gutter` | 16 to 40 px, more on ultrawide screens | Side space |
