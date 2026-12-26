# Design

The direction is not chosen yet (F-06). This file holds what any direction must respect, and later the tokens.

## Idea

A cinema just before the film starts. The interface is the room with its lights on: useful, calm, warm. The film brings the colour. When you decide, the lights go down.

It should not look like Netflix (rows of carousels on black) or Letterboxd (a dense green and orange grid).

## Lights down

The signature moment, used when a film is chosen in Tonight or matched in a room.

1. Everything except the chosen film dims.
2. Its backdrop opens up and the colours of its poster fill the room.
3. The essentials remain: title, where to watch, when it ends.

About two seconds, can be skipped, never blocks input. With reduced motion it is a plain fade to the end state. In a room all phones start together, on the server's message.

## Layout

- Phone first: rooms and Tonight are used from the sofa, with one hand.
- Posters keep 2:3 and backdrops 16:9. Space is reserved before the image loads.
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

To be filled by F-06: typefaces, colours, spacing, radii.
