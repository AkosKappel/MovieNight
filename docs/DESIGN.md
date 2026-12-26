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

## Motion

- Motion explains where something came from or went. No decoration on scroll.
- 150 to 250 ms for interface feedback; only lights down takes longer.
- CSS and View Transitions first, a library only if they fall short.

## States

Every view has a loading, empty, partial and error state, designed with the view. Skeletons have the shape of the content. Empty states offer the next action.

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
