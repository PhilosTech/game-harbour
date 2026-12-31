# Living Chronicles

| | |
| --- | --- |
| Slug | `living-chronicles` |
| Status | Active, in development |
| Route | `/[locale]/chronicles` (landing), `/[locale]/chronicles/play/...` (players), `/[locale]/chronicles/bridge/...` (Master Bridge) |
| Code | Landing in `src/ecosystems/living-chronicles/`; the rest still in the shared `src/` folders. New code goes to `src/ecosystems/living-chronicles/` |

Portal-wide topics (stack, setup, deployment, accounts): [platform/architecture.md](../../platform/architecture.md).

## What it is

Living Chronicles is a narrative tabletop game for a group in one room. A human host tells the story and makes the calls; players take part from their phones. The app keeps everyone's screens in sync, but it never plays instead of the host.

Stories are grounded in realism: no magic or supernatural elements.

## Roles and devices

| Role | What they do | Device |
| --- | --- | --- |
| **Host** | Has a portal account. In **Master Bridge** they keep a library of games, create and edit games, start sessions and run them from the host console | Laptop or tablet, phone possible |
| **Player** | Joins with a room code and a name, picks a hero, follows the scene and rolls dice | Mostly a phone |

## How a session goes

1. The host picks a game from the library and starts a session. The app shows a room code.
2. Players open Living Chronicles on their phones (`/[locale]/chronicles`), enter the code and their name.
3. In the lobby each player chooses a hero and marks themselves ready.
4. The host starts the game and moves through scenes: revealing text, tasks and illustrations to the players when the story calls for it, and asking for dice rolls.
5. Dice are rolled on the server and shown to everyone with a 3D animation.
6. In the last scene the host shows the ending the group reached. In a scene marked "Personal endings of the heroes", outcome texts are kept for this moment and shown after the shared ending, hero by hero.
7. The host ends the session.

### Fewer players than roles

A game can be played with fewer players than it has roles. The tasks of a role nobody took stay in the game: another hero stands in. The console suggests the hero with the fewest tasks in the scene, gives the host a line to say, and the server adds a flat +4 to the roll (`STAND_IN_BONUS`). The host can pick another player or skip the task. Rolls on a scale die get no bonus.

Before the first scene the console lists the roles nobody plays and offers one line that explains it for the whole game. After a stand-in's roll it reminds the host that the text was written for another hero. The import check simulates a full table and a table of four and warns when an ending's odds differ too much.

### Rolls: who decides what

- The player whose task it is taps a way to do it on the phone; for a role nobody took, any player can. The server checks the choice (`planTaskChoice`) and the console preselects that way. The host can still pick another one.
- The host makes a roll easier (+d4) or harder (-d6) with one tap, and can ask for a reroll: the outcome is undone, its text leaves the players' screens and the same roll is requested again.
- Players see finished tasks marked as done and how much each visible counter changed. Difficulty numbers and totals stay with the host.

Host-only notes and preparation material are never sent to players' devices.

## Creating games

Hosts build games in the Master Bridge editor: heroes, scenes, tasks, illustrations and notes for the host. Games can be private or public, and a public game can be duplicated by another host as a starting point. Scene drafts can also be prepared with an external AI model and imported into the editor.

### Add-ons

Optional mechanics, off by default. The host switches them on next to the level in the editor; a game without them plays exactly as before. To extend a finished game, duplicate it and switch them on in the copy.

| Add-on | What it does |
| --- | --- |
| Help and voting on phones | Players offer help and vote on group decisions; the host decides |
| Paired tasks | Two heroes are asked to roll at the same time |
| Success at a cost | A miss by 1-3 can become a success for one step of a counter |
| Echoes of the past | Paragraphs added to a scene when earlier decisions meet their conditions |
| Mid-game twist | One event that makes checks on one trait harder and on another easier until the end |
| Personal goals | Every hero has a secret goal; the host reveals the result in the finale |
| Items | Success in a task gives a thing that makes one later roll easier |
| Branch | Of two consecutive scenes only the one whose conditions hold is played |

The first and third are rules only. The others need content: the editor builds a separate AI prompt for the saved game, checks the answer and saves it. The list of add-ons is in `GameTemplate.generationSettings.addOns`, the content in `addOnData` of `GameTemplate` and `GameScene`. Code: `src/ecosystems/living-chronicles/add-ons/` (types, checks) and `src/session-engine/room-add-ons.ts` (rules in a session).

## Main data models

`GameTemplate` (a game), `GameHeroSlot`, `GameTrait`, `GameScene`, `GameSceneTask`, `GameSceneIllustration`, `LiveSession` (a room), `SessionPlayer` and `SessionEvent` (the event log the room state is built from). See `prisma/schema.prisma`.

## Glossary

| Term | Meaning |
| --- | --- |
| **Master Bridge** | The host area: library, editor, session console |
| **Game** | A game template: heroes, scenes, tasks |
| **Session** (room) | A live run of a game, joined by room code |
| **Scene** | One step of the story: text, tasks, illustrations, host notes |
