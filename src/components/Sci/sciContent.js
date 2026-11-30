// Content for the SCI engineering page (/#/sci).
// Public page: no internal identifiers, colleague names, costs, pricing or security specifics.
// Facts come only from John's reviewed portfolio material.

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const media = (name) => `${base}sci/${name}`

// Swimlanes used by most diagrams: frontend, backend, data and outside services.
const APP_LANES = [
    { id: 'b', label: 'Browser' },
    { id: 's', label: 'Our servers' },
    { id: 'd', label: 'Data & services' },
]

export const sections = [
    {
        id: 'plan',
        title: 'Plan the study',
        role: 'I led it',
        summary: 'A Word or PDF proposal becomes a checked study protocol.',
        proofLine: 'Live in the product as “Pre-fill from a proposal”. I am the sole author of the document service and file storage, with tests for value repair, access and clean-up.',
        proofMore: 'Uploaded files are locked to their owner by database rules, with a test.',
        decisions: [
            { step: 2, title: 'Parse files on our own servers', body: 'The first version sent files to an outside cloud service to be read. I moved parsing onto our own servers, so unpublished research plans no longer go to an outside parsing company.' },
            { step: 4, title: 'The AI fills a typed form; code checks every value', body: 'The model can only answer inside a fixed form. About 20 fields accept only fixed values, so code repairs near-misses and drops anything invalid. One bad value never breaks the whole upload.' },
            { step: 6, title: 'A person saves, not the AI', body: 'The AI never writes to the study directly. The researcher reviews and edits the filled form before it is saved.' },
        ],
        lede: [
            'Researchers usually write their study plan first, as a Word or PDF proposal. They upload it, and SCI fills in the key fields of the study protocol (the formal plan of the study).',
            'Every section the proposal does not cover is flagged as empty. The researcher reviews and edits everything before saving.',
        ],
        diagram: {
            title: 'From a Word file to a checked study plan',
            summary: 'The browser uploads a file. Our Python service turns it into plain text. A language model fills a fixed, typed form. Code repairs or drops values that do not fit and flags empty sections. The researcher reviews the result before it is saved to the database.',
            lanes: APP_LANES,
            nodes: [
                { id: 'up', lane: 'b', row: 0, title: 'Upload', lines: ['Word · PDF · Excel'] },
                { id: 'parse', lane: 's', row: 1, title: 'Document service', lines: ['Python · MarkItDown'] },
                { id: 'extract', lane: 's', row: 2, title: 'Typed extraction', lines: ['BAML form'] },
                { id: 'llm', lane: 'd', row: 2, title: 'Language model', lines: ['answers in a form'] },
                { id: 'check', lane: 's', row: 3, title: 'Code checks', lines: ['repair or drop'] },
                { id: 'gaps', lane: 's', row: 4, title: 'Gap flags', lines: ['empty · in progress'] },
                { id: 'review', lane: 'b', row: 5, title: 'You review', lines: ['edit, then save'] },
                { id: 'db', lane: 'd', row: 5, title: 'Study protocol', lines: ['database'] },
            ],
            edges: [
                { from: 'up', to: 'parse', label: 'file', step: 1 },
                { from: 'parse', to: 'extract', label: 'plain text', step: 2 },
                { from: 'extract', to: 'llm', label: 'fill form', step: 3, both: true },
                { from: 'extract', to: 'check', label: 'typed answer', step: 4, side: 'left' },
                { from: 'check', to: 'gaps', label: '', step: 5 },
                { from: 'gaps', to: 'review', label: 'pre-filled form', step: 6 },
                { from: 'review', to: 'db', label: 'save', step: 6 },
            ],
            steps: [
                { n: 1, nodes: ['up'], title: 'Upload the proposal', body: 'Word, PDF, PowerPoint or Excel, up to 50 MB. Each upload is a metered AI action: it uses AI credit.' },
                {
                    n: 2, nodes: ['parse'], title: 'Turn it into plain text', key: true,
                    body: 'A Python service reads the file and turns it into plain text, on our own servers.',
                    why: 'The first version sent files to an outside cloud service to be read. I moved parsing onto our own servers, so unpublished research plans no longer go to an outside parsing company.',
                },
                {
                    n: 3, nodes: ['extract', 'llm'], title: 'The AI fills a fixed form',
                    body: 'BAML (a tool for typed AI calls) gives the model a fixed form. It can only answer inside that structure, not with free text. It fills the fields a researcher would otherwise retype: the question, design, participants, what is measured, the intervention and the setting.',
                },
                {
                    n: 4, nodes: ['check'], title: 'Code checks every value',
                    body: 'About 20 fields accept only fixed values, such as the design type. The AI sometimes invents new ones. Code maps near-misses to the right value, renumbers IDs, fixes cross-references, and drops anything invalid with a warning.',
                    why: 'One bad value should never break the whole upload.',
                },
                { n: 5, nodes: ['gaps'], title: 'Flag the gaps', body: 'Each section is marked complete, in progress or empty. (The section-completeness rules are a teammate’s.)' },
                {
                    n: 6, nodes: ['review', 'db'], title: 'You review, then save',
                    body: 'The researcher sees the filled form, edits it, and saves.',
                    why: 'The AI never writes to the study directly. It fills a typed form, code decides what fits, and a person decides what is saved.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'A single-case study plan has about 15 sections. Researchers had already written most of it in their proposal, and retyping it is slow.' },
            { label: 'What I tried first', text: 'Files went to an outside cloud service to be read. To choose a parser I tested several: LiteParse crashed at runtime, and I researched LangExtract.' },
            { label: 'What changed', text: 'I moved parsing in-house. MarkItDown became the default. docling reads tables better, but it needs about 2 GB of model files, more than our hosting allows, so it sits behind a switch.' },
            { label: 'The decision', text: 'The AI fills a form; code decides what gets saved. Extraction covers only the key fields, and everything else is flagged for the researcher.' },
            { label: 'The result', text: 'Live in the product as “Pre-fill from a proposal”, with tests for value repair, access and clean-up.' },
        ],
        story: {
            title: 'A bug only someone who knew the research would catch',
            text: 'In a reversal study the phases are named A, B, A, B. The AI’s answer was looked up by name, so the second “A” silently overwrote the first, and the rule “switch phases when the data is stable” pointed at the wrong phase. A two-pass rename to A1, B1, A2, B2 fixed it.',
        },
        shots: {
            caption: 'Real screen: a new study pre-filled from a fictional sample proposal. The tracker shows which sections are still empty. Demo data.',
            options: [{ label: 'Pre-filled study', src: 'plan-filled.webp', w: 1600, h: 900, alt: 'Study setup page: the research question and the design (multiple baseline across three participants) are filled in from the proposal; other sections are still empty.' }],
        },
    },
    {
        id: 'coedit',
        title: 'Live co-editing',
        role: 'I led it',
        summary: 'Co-authors edit the same document at once.',
        chapter: 'Write it together',
        tocTitle: 'Write it together: live co-editing',
        proofLine: 'In production since July 7, 2026. Its 108 test files include randomized merge tests, and undo is verified across 500 random edit sequences.',
        proofMore: 'Co-editing data is stored in the US and purged after 24 hours idle.',
        decisions: [
            { step: 2, title: 'One referee per document', body: 'My first version used a ready-made broadcast service. Nothing decided the order of simultaneous edits, so screens drifted apart, and I removed it after two days. Now each open document has one small server that puts every edit in a single order.' },
            { step: 3, title: 'Merge typing with operational transform', body: 'A report is one long field, so a lock would lock the whole report. Yjs (another sync library) would have meant replacing the editor. Operational transform (OT) fit the referee that was already in place.' },
            { step: 4, title: 'Saved means stored by the referee', body: 'Once the referee stores an edit, it counts as saved. I wrote this promise down, and rejected two others in writing: saving to the database on every keystroke (slow) and keeping edits only in memory (data loss).' },
        ],
        lede: [
            'Before, if two co-authors had the same document open, whoever saved second silently erased the other’s work.',
            'Now they edit the same report, poster, table, graph or study plan at once, and see each other’s changes live. I designed the architecture and built poster, table and report co-editing. The graph sync engine and the report’s offline edit log are a teammate’s.',
        ],
        diagram: {
            title: 'Every edit passes through one referee per document',
            summary: 'Your browser shows your edit at once and sends it over a WebSocket to one referee for the document, a Cloudflare Durable Object. The referee checks access, merges and numbers the edit, stores it and sends it to everyone else. Every few seconds it saves batches to MongoDB through the app server. PDF export and AI first ask for a final save, then read from the database.',
            lanes: APP_LANES,
            nodes: [
                { id: 'you', lane: 'b', row: 0, title: 'You type', lines: ['shows at once'] },
                { id: 'ref', lane: 's', row: 1, title: 'Referee', lines: ['Durable Object'] },
                { id: 'export', lane: 'd', row: 1, title: 'PDF export · AI', lines: ['need the latest'] },
                { id: 'others', lane: 'b', row: 2, title: 'Co-authors', lines: ['get the edit'] },
                { id: 'app', lane: 's', row: 3, title: 'App server', lines: ['Vercel'] },
                { id: 'db', lane: 'd', row: 3, title: 'Main database', lines: ['MongoDB'] },
            ],
            edges: [
                { from: 'you', to: 'ref', label: 'WebSocket', step: 2 },
                { from: 'ref', to: 'others', label: 'broadcast', step: 4 },
                { from: 'ref', to: 'app', label: 'every few seconds', step: 5 },
                { from: 'app', to: 'db', label: 'save batch', step: 5 },
                { from: 'export', to: 'ref', label: '1 · save now', step: 6 },
                { from: 'export', to: 'db', label: '2 · read', step: 6 },
            ],
            steps: [
                { n: 1, nodes: ['you'], title: 'You type', body: 'Your screen updates at once. The edit is also queued in a browser outbox, so it survives going offline.' },
                {
                    n: 2, nodes: ['ref'], title: 'One referee per document', key: true,
                    body: 'Each open document gets its own small server: a Cloudflare Durable Object (a tiny server that owns one piece of state). Edits reach it over a WebSocket, an always-open connection. It checks that you are allowed, with a signed ticket.',
                    why: 'My first version used a ready-made broadcast service. Nothing decided the order of simultaneous edits, so screens drifted apart. Two days later I removed it. It never shipped.',
                },
                {
                    n: 3, nodes: ['ref'], title: 'Merge and number the edit',
                    body: 'In a report, two people can type in the same paragraph. The referee merges their edits with operational transform (OT: it shifts one edit’s position to account for the other), then gives the edit a sequence number.',
                    why: 'A report is one long field, so a lock would lock the whole report. Yjs (another sync library) would have meant replacing the editor. OT fit the referee that was already in place.',
                },
                {
                    n: 4, nodes: ['ref', 'others'], title: 'Store it, then send it to everyone',
                    body: 'Once the referee stores the edit, it counts as saved. Then the referee sends it to every other co-author.',
                    why: 'I wrote this promise down, and rejected two others in writing: “save to the database on every keystroke” (slow) and “keep edits only in memory” (data loss).',
                },
                { n: 5, nodes: ['app', 'db'], title: 'Save in the background', body: 'Every few seconds, the referee saves a batch of edits to the main database through the app server. The database is a copy a few seconds behind.' },
                { n: 6, nodes: ['export', 'ref', 'db'], title: 'Exports see the latest', body: 'PDF export and AI features first ask the referee for a final save, then read from the database.' },
            ],
        },
        journey: [
            { label: 'The problem', text: 'Whoever saved second erased the other person’s work, with no warning.' },
            { label: 'What I tried first', text: 'A ready-made broadcast service. It relayed edits but nothing ordered them, so each screen ended up different.' },
            { label: 'What changed', text: 'One referee per document puts every edit in a single order, so every screen ends with the same document.' },
            { label: 'The decision', text: 'Different editors get different rules, chosen by how each one is used (see the table below).' },
            { label: 'The result', text: 'In production since July 7, 2026. Rejected edits now roll back visibly, and any protocol change forces the app and the referee to redeploy together.' },
        ],
        rules: {
            caption: 'Rules per editor',
            rows: [
                ['Graph', 'No locks', 'One change touches many parts of the figure, so edits merge.'],
                ['Data table', 'Lock per cell', 'A cell is reserved while someone types in it.'],
                ['Poster', 'Lock per text box', 'A box is reserved while focused; other changes merge.'],
                ['Study details', 'Lock per field', 'Released after 90 seconds idle.'],
                ['Report', 'True co-typing', 'Two people in one paragraph, merged by the server.'],
            ],
        },
        story: {
            title: 'Agents built it, with required checkpoints',
            text: 'I split the report editor’s build into 11 phases, one AI sub-agent each. At checkpoint phases the run stopped if the merge tests failed, and a fresh agent then audited the result against the plan. I covered the risk with property-based tests (tests that try many random inputs), a byte-identical guard between client and server, and randomized undo cases.',
        },
        clips: {
            type: 'tabs',
            title: 'See it in four editors',
            label: 'Co-editing clips',
            intro: 'Two demo accounts in two browsers, recorded live: Riley’s screen on the left, Jordan’s on the right. Jordan makes the change; watch what Riley sees.',
            introNarrow: 'Riley’s screen. Jordan makes the change in his own browser; watch what Riley sees.',
            items: [
                {
                    tab: 'Graph', src: 'co-graph.mp4', poster: 'co-graph-poster.webp', w: 1920, h: 624, dark: true, split: true,
                    name: 'Graph editor, two screens side by side',
                    caption: 'Graph: Jordan clicks Variance band. On Riley’s screen that row gets his JP tag, and when he turns the band on, the shaded bands appear on her graph at once. Graphs take no locks; edits merge.',
                },
                {
                    tab: 'Table', src: 'co-table.mp4', poster: 'co-table-poster.webp', w: 1920, h: 624, dark: true, split: true,
                    name: 'Table editor, two screens side by side',
                    caption: 'Table: Jordan double-clicks a cell. Riley sees it outlined with his JP tag, so the cell is his while he types. He enters 12 and presses Enter, and her cell changes from 10 to 12.',
                },
                {
                    tab: 'Study details', src: 'co-setup.mp4', poster: 'co-setup-poster.webp', w: 1920, h: 624, dark: true, split: true,
                    name: 'Study details page, two screens side by side',
                    caption: 'Study details: Jordan clicks the research question. Riley sees a “Jordan P.” chip on the field, a caret flag with his name, and his sentence appearing as he types. Typing is sped up 1.5×.',
                },
                {
                    tab: 'Poster', src: 'co-poster.mp4', poster: 'co-poster-poster.webp', w: 1920, h: 624, dark: true, split: true,
                    name: 'Poster editor, two screens side by side',
                    caption: 'Poster: Jordan’s named cursor moves across Riley’s poster. He double-clicks the title and she sees “Jordan Patel editing” on it: the box is his until he presses Escape. The hold is sped up 3×.',
                },
            ],
        },
    },
    {
        id: 'figures',
        title: 'The AI Editor',
        role: 'Graph and poster AI Editor: mine · Table: I led it',
        summary: 'Type the change you want; keep it or undo it.',
        chapter: 'Make the figures',
        tocTitle: 'Make the figures: the AI Editor',
        proofLine: 'I designed and built the first version of the graph’s AI Editor, wrote every commit of the poster’s, and led the table’s. AI edits work alongside live co-authors.',
        proofMore: 'The review cards are built for screen-reader users.',
        decisions: [
            { step: 1, title: 'It can decline plainly', body: 'Asked for something it can’t do, an AI tends to do something nearby and report success. A list of each editor’s limits lets it decline plainly.' },
            { step: 2, title: 'The AI picks from a menu of actions', body: 'If an AI writes code or rewrites a figure freely, it can break it in ways nobody notices. With a fixed menu of typed actions, every change is bounded, reviewable and always drawable.' },
            { step: 5, title: 'Checked before drawing, undone exactly', body: 'Anything that would break the figure is blocked before it is drawn. On posters the change travels as operations through live co-editing, so Reject is an exact undo, even while a co-author is editing.' },
        ],
        lede: [
            'Research graphs, tables and posters have hundreds of settings. With the AI Editor, a researcher types the change she wants, sees the before and after, and keeps it or undoes it.',
            'The poster, table and graph editors each have the AI Editor. In all three, the AI picks from a menu of the editor’s own actions, and code applies them.',
        ],
        diagram: {
            title: 'The AI may press the app’s buttons, never draw on the page',
            summary: 'A request from the browser goes to a classifier on our servers, which fetches only the study facts it needs. The language model picks an action from a fixed menu and fills in that action’s typed settings. Code validates the change before drawing and applies it as operations. The browser shows before and after with Accept and Reject.',
            lanes: APP_LANES,
            nodes: [
                { id: 'ask', lane: 'b', row: 0, title: 'You ask', lines: ['“add a bullet…”'] },
                { id: 'cls', lane: 's', row: 1, title: 'Classifier', lines: ['question or edit?'] },
                { id: 'facts', lane: 'd', row: 1, title: 'Study data', lines: ['only facts needed'] },
                { id: 'menu', lane: 's', row: 2, title: 'Action menu', lines: ['typed registry'] },
                { id: 'llm', lane: 'd', row: 2, title: 'Language model', lines: ['picks + fills form'] },
                { id: 'check', lane: 's', row: 3, title: 'Validate', lines: ['before drawing'] },
                { id: 'show', lane: 'b', row: 4, title: 'Before / after', lines: ['Accept · Reject'] },
                { id: 'ops', lane: 's', row: 4, title: 'Apply', lines: ['as operations'] },
            ],
            edges: [
                { from: 'ask', to: 'cls', label: 'request', step: 1 },
                { from: 'facts', to: 'cls', label: 'context', step: 1 },
                { from: 'cls', to: 'menu', label: 'an edit', step: 2 },
                { from: 'menu', to: 'llm', label: 'choose + fill', step: 3, both: true },
                { from: 'menu', to: 'check', label: 'typed settings', step: 4, side: 'left' },
                { from: 'check', to: 'ops', label: 'safe', step: 5 },
                { from: 'ops', to: 'show', label: 'preview', step: 5 },
            ],
            steps: [
                {
                    n: 1, nodes: ['ask', 'cls', 'facts'], title: 'Understand the request',
                    body: 'A small first step sorts the request: a question, an edit, or off-topic. It fetches only the study facts it needs.',
                    why: 'Asked for something it can’t do, an AI tends to do something nearby and report success. A list of each editor’s limits lets it decline plainly. I cut an agent’s proposal to add an extra AI step for this.',
                },
                {
                    n: 2, nodes: ['menu'], title: 'Pick from a menu of actions', key: true,
                    body: '21 poster actions, 31 table actions and 40+ graph actions, kept in a typed tool registry: the fixed list of actions the AI may use.',
                    why: 'If an AI writes code or rewrites a figure freely, it can break it in ways nobody notices. With a menu, every change is bounded, reviewable and always drawable.',
                },
                {
                    n: 3, nodes: ['menu', 'llm'], title: 'Fill in that action’s form',
                    body: 'The AI sees only the settings that one action needs, described by a JSON schema (a typed description of the allowed values).',
                    why: 'Sending the whole figure every time is slow and costly. The question-or-edit step alone saves about 485 tokens per request.',
                },
                { n: 4, nodes: ['check'], title: 'Check before drawing', body: 'Anything that would break the figure is blocked. The AI explains why, and what to try instead.' },
                {
                    n: 5, nodes: ['ops', 'show'], title: 'You see before and after',
                    body: 'On posters, the change travels as operations through live co-editing. So Reject is an exact undo, even while a co-author is editing.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'Hundreds of settings per figure. Researchers should not have to search through menus to change one.' },
            { label: 'Where I started', text: 'Graphs were the hardest figure, so I designed their AI Editor first, in September 2025: choose actions, don’t write code, with a test page for each action.' },
            { label: 'What changed', text: 'I logged every request (request, context, model, cost) and built a benchmark that scores answers field by field to compare models. Then 42 more graph actions, each with its own test data.' },
            { label: 'The decision', text: 'Check before drawing (October 2025). That graph design became the template for the table and poster editors.' },
            { label: 'The result', text: 'The graph’s AI Editor shipped in October 2025 with “change cards” listing every setting that changed. Since September 2026 it runs on a teammate’s newer agent loop.' },
        ],
        clips: {
            type: 'lead',
            title: 'See it in three editors',
            items: [
                {
                    src: 'ai-poster.mp4', poster: 'ai-poster-poster.webp', w: 1600, h: 900,
                    name: 'Poster AI Editor: add a bullet, review it, reject it',
                    caption: 'Poster: Riley asks the AI Editor (the Ask AI button on posters) “Add a bullet to the Conclusion: sessions took about 10 minutes a day.” The AI adds it and lists the change as original vs. proposed. Reject puts the text back exactly. Typing and the AI’s wait are sped up.',
                },
                {
                    src: 'ai-table.mp4', poster: 'ai-table-poster.webp', w: 1600, h: 900,
                    name: 'Table AI Editor: round values, apply, undo',
                    caption: 'Table: in the table’s AI Editor, “Round all values to one decimal place.” The proposal marks the three changed columns, 2 decimals → 1. Apply changes turns 100.00 into 100.0, and Undo brings the decimals back.',
                },
                {
                    src: 'ai-graph.mp4', poster: 'ai-graph-poster.webp', w: 1600, h: 900,
                    name: 'Graph AI Editor: rename the y-axis, then undo',
                    caption: 'Graph: in the graph’s AI Editor, “Change the y-axis title to Words read correctly per minute.” The title changes on the graph, the reply shows what it was and what it is now, and Undo restores it.',
                },
            ],
            note: 'The AI Editor works the same way for the researcher in all three: the AI picks from a menu of the editor’s own typed actions, you see exactly what changed, and you can reject or undo it. The poster and table follow the path in the diagram above. The graph AI now runs on a teammate’s newer agent loop: it can read the figure and re-plan before it finishes, but it still edits only through the graph’s typed actions, checked before drawing.',
        },
    },
    {
        id: 'poster',
        title: 'Poster studio',
        role: 'I led it',
        summary: 'The AI drafts the poster; the researcher finishes it inside SCI.',
        chapter: 'Present it',
        tocTitle: 'Present it: poster studio',
        proofLine: '83% of the poster editor’s commits are mine, and 89% of its save-and-sync engine’s. I added groups, layers, rotation and crop, and wrote all of the poster’s AI Editor.',
        decisions: [
            { step: 2, title: 'Save changes, not the poster', body: 'A poster is one big document that people edit for hours. Saving the whole thing on every drag is slow, and a crash loses work. So each edit is saved as a small operation that also knows how to undo itself.' },
            { step: 3, title: 'Saved in the browser first', body: 'The operation waits in an outbox inside the browser’s own database (IndexedDB). It survives a reload, a crash, or going offline.' },
            { step: 4, title: 'One path for people, co-authors and AI', body: 'Because edits were already small operations, live co-editing, AI edits and an exact Reject could all reuse them later.' },
        ],
        lede: [
            'Researchers used to export their graphs and rebuild a conference poster by hand in PowerPoint or Canva. When the data changed, they did it again.',
            'In SCI they don’t need an outside tool. The AI drafts the poster from the study, and the researcher finishes it right inside SCI: drag, resize, restyle, crop and export.',
        ],
        why: 'Researchers already know how to edit in Canva and PowerPoint. If our editor felt like a clunky internal tool, they would go back to those apps. So I brought that editing experience into SCI. The editor started as a teammate’s prototype. I turned it into a full editor and added the tools people expect: groups, layers, rotation and crop.',
        diagram: {
            title: 'What happens when you recolor a poster',
            summary: 'An edit in the browser becomes a small operation that knows its own undo. It waits in a browser outbox, goes to the sync server, and is folded into snapshots in the database. AI edits arrive as operations on the same path.',
            lanes: APP_LANES,
            nodes: [
                { id: 'edit', lane: 'b', row: 0, title: 'You edit', lines: ['drag · type · recolor'] },
                { id: 'ai', lane: 's', row: 0, title: 'AI Editor', lines: ['sends operations'] },
                { id: 'op', lane: 'b', row: 1, title: 'Operation', lines: ['do + its undo'] },
                { id: 'outbox', lane: 'b', row: 2, title: 'Browser outbox', lines: ['IndexedDB'] },
                { id: 'sync', lane: 's', row: 2, title: 'Sync server', lines: ['one per poster'] },
                { id: 'snap', lane: 'd', row: 3, title: 'Snapshots', lines: ['MongoDB'] },
            ],
            edges: [
                { from: 'edit', to: 'op', label: 'becomes', step: 2, side: 'left', dx: -14 },
                { from: 'op', to: 'outbox', label: 'queued', step: 3 },
                { from: 'outbox', to: 'sync', label: 'sends', step: 4 },
                { from: 'sync', to: 'snap', label: 'folds in', step: 5 },
                { from: 'ai', to: 'op', label: 'AI ops', step: 6, dx: 18 },
            ],
            steps: [
                { n: 1, nodes: ['edit'], title: 'You make an edit', body: 'Drag a box, type, or recolor the whole poster in one click.' },
                {
                    n: 2, nodes: ['op'], title: 'The edit becomes an operation',
                    body: 'Each edit is saved as a small operation that also knows its inverse: how to undo itself. A recolor becomes “do: scheme → Violet” and “undo: scheme → Forest”.',
                    why: 'A poster is one big document that people edit for hours. Saving the whole thing on every drag is slow, and a crash loses work. So I save changes, not the poster.',
                },
                { n: 3, nodes: ['outbox'], title: 'Saved in the browser first', body: 'The operation waits in an outbox inside the browser’s own database (IndexedDB). It survives a reload, a crash, or going offline.' },
                {
                    n: 4, nodes: ['sync'], title: 'Sent to the sync server',
                    body: 'The outbox sends operations to the server that keeps each poster in order. Live co-editing (part 2) uses this same path.',
                    why: 'Because edits were already small operations, live co-editing, AI edits and an exact Reject could all reuse them later.',
                },
                { n: 5, nodes: ['snap'], title: 'Folded into snapshots', body: 'The database keeps a compact copy of the poster, not every step forever.' },
                {
                    n: 6, nodes: ['ai', 'op'], title: 'AI edits use the same path',
                    body: 'When you ask the AI Editor for a change, it arrives as operations too. Reject runs the inverses, so the poster goes back exactly, even while a co-author is editing.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'Posters are big documents, edited for hours. Researchers rebuilt them by hand each time the data changed.' },
            { label: 'The obvious way', text: 'Save the whole poster after every change. That is slow, and a browser crash loses work.' },
            { label: 'What changed', text: 'I saved changes instead: small operations that know their inverse, queued in the browser and folded into snapshots.' },
            { label: 'The decision', text: 'Nothing is destroyed. Even a crop is stored as fractions of the original figure, not pixels, so it can always be undone. I wrote this up as the project’s first architecture decision record (a short document that records a design choice and why).' },
            { label: 'The result', text: 'Researchers finish their poster in SCI with editing tools they already know. Graphs and tables stay linked to the study, not pasted in as images.' },
        ],
        shots: {
            label: 'Color scheme',
            caption: 'Real screens of the same poster. One click recolors every section; the layout and text do not move. Demo data.',
            options: [
                { label: 'Forest & sage', src: 'poster-forest.webp', w: 1300, h: 602, alt: 'The AI-drafted poster in the Forest and sage scheme: green title and mint background.' },
                { label: 'Violet accent', src: 'poster-violet.webp', w: 1300, h: 603, alt: 'The same poster recolored with a violet title band.' },
                { label: 'Clinical slate', src: 'poster-slate.webp', w: 1300, h: 603, alt: 'The same poster recolored with a dark navy title band.' },
            ],
        },
    },
    {
        id: 'billing',
        title: 'Billing with Stripe',
        role: 'I led it',
        summary: 'I integrated Stripe: plans, checkout, seats and AI credit.',
        chapter: 'Share it and pay',
        tocTitle: 'Share it and pay: billing with Stripe',
        proofLine: '86% of billing commits are mine, with 31 written design decisions. A real charge and refund were verified in production.',
        proofMore: 'A nightly mismatch report and a daily payment-message alert are in place.',
        decisions: [
            { step: 3, title: 'The same message twice is ignored', body: 'Payment services resend messages, so one purchase can arrive twice. A log of message IDs stops exact repeats, and a uniqueness rule in the database means a monthly renewal extends one record instead of creating twelve a year.' },
            { step: 4, title: 'The purchase records are the source of truth', body: 'Stripe writes them; access checks only read them. So access checks stay fast and keep working during a Stripe outage.' },
            { step: 5, title: 'The database decides access', body: 'Rules inside the database refuse edits without a valid license, even if app code forgets to check. Only the invitee’s own plan makes them free on someone else’s study, so one paid seat can’t hand out free editors.' },
        ],
        lede: [
            'I integrated Stripe and built SCI’s billing system, which turned SCI from a free tool into a paid product. A researcher picks a plan, pays in Stripe Checkout, and comes back to an active subscription with editor seats and an AI budget.',
            'Behind that, every share and every AI request must answer three questions: who may edit, who pays for their seat, and whose AI budget pays.',
        ],
        diagram: {
            title: 'Money in and access out meet only at the purchase records',
            summary: 'Money in: a payment happens at Stripe Checkout, Stripe sends a webhook to our server, the message ID is logged so a repeat is ignored, and the purchase is written once to the purchase records. Access out: when someone clicks edit, share or AI, rules in the database decide using the purchase records, and the AI wallet reserves credit and settles after. Access checks never wait on Stripe.',
            lanes: APP_LANES,
            nodes: [
                { id: 'buy', lane: 'b', row: 0, title: 'Checkout', lines: ['plan · seats · credit'] },
                { id: 'stripe', lane: 'd', row: 0, title: 'Stripe', lines: ['payment'] },
                { id: 'hook', lane: 's', row: 1, title: 'Webhook handler', lines: ['verify signature'] },
                { id: 'ledger', lane: 's', row: 2, title: 'Message-ID log', lines: ['repeat → ignore'] },
                { id: 'records', lane: 'd', row: 3, title: 'Purchase records', lines: ['one per purchase'] },
                { id: 'click', lane: 'b', row: 4, title: 'Someone clicks', lines: ['edit · share · AI'] },
                { id: 'rules', lane: 'd', row: 4, title: 'Database rules', lines: ['no license, no edit'] },
                { id: 'wallet', lane: 's', row: 5, title: 'AI wallet', lines: ['reserve → settle'] },
            ],
            edges: [
                { from: 'buy', to: 'stripe', label: 'pays', step: 1 },
                { from: 'stripe', to: 'hook', label: 'webhook', step: 2 },
                { from: 'hook', to: 'ledger', label: 'message ID', step: 3 },
                { from: 'ledger', to: 'records', label: 'write once', step: 4 },
                { from: 'records', to: 'rules', label: 'reads', step: 5 },
                { from: 'click', to: 'rules', label: 'may I?', step: 5 },
                { from: 'rules', to: 'wallet', label: 'AI request', step: 6 },
            ],
            steps: [
                {
                    n: 1, nodes: ['buy', 'stripe'], title: 'Payment happens at Stripe',
                    body: 'Plans, seats and AI top-ups are bought through Stripe Checkout. Upgrades apply at once with proration (you pay only for the rest of the period). Downgrades wait for the period end. Cancel, resume and refund are covered, and institutions can buy through quotes and invoices.',
                },
                {
                    n: 2, nodes: ['hook'], title: 'Stripe messages our server',
                    body: 'Stripe sends a webhook: a message to our server when something happens. We check its signature, so we know it is really Stripe.',
                    why: 'Answer webhooks fast and record handler failures. That way a bug in a handler cannot make Stripe resend the same message many times.',
                },
                {
                    n: 3, nodes: ['ledger'], title: 'The same message twice is ignored',
                    body: 'Payment services resend messages, so one purchase can arrive twice. A log of message IDs stops exact repeats.',
                    why: 'A second layer sits in the database: a uniqueness rule means a monthly renewal extends one record instead of creating twelve a year.',
                },
                {
                    n: 4, nodes: ['records'], title: 'Record what was bought, once', key: true,
                    body: 'One message type owns each kind of purchase and writes it once. Renewals extend the record, with a grace period in case a message is lost.',
                    why: 'The purchase records are the source of truth, not Stripe. Access checks stay fast and keep working during a Stripe outage.',
                },
                {
                    n: 5, nodes: ['click', 'rules', 'records'], title: 'The database decides access',
                    body: 'When someone edits, shares or creates, rules inside the database refuse edits without a valid license, even if app code forgets to check. They add up plan, seats and top-ups for the person, team and workspace.',
                    why: 'Seat rules that cannot be misused: only the invitee’s own plan makes them free on someone else’s study, so one paid seat can’t hand out free editors.',
                },
                {
                    n: 6, nodes: ['wallet'], title: 'Charge the right AI budget',
                    body: 'Each AI request reserves credit first and settles after, from the right wallet: personal, organization or classroom.',
                    why: 'I merged five separate usage paths into this one metering point.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'SCI needed plans, subscriptions, seats and AI credit, without charging anyone twice or blocking their work.' },
            { label: 'Where I started', text: 'Nine days after a teammate’s payment scaffold landed, I took billing to production. I wrote most of it and owned its 31 design decisions, each written down with the alternative I rejected.' },
            { label: 'What changed', text: 'In testing, an upgrade created a second subscription instead of replacing the first. I fixed it before launch and wrote a three-layer hardening plan.' },
            { label: 'The decision', text: 'Money in and access out meet only at the purchase records. Stripe writes them; access checks only read them.' },
            { label: 'The result', text: 'A launch rehearsal where all 4 test suites passed with zero mismatches, and a real charge and refund verified in production.' },
        ],
        story: {
            title: 'Production behind guardrails',
            text: 'Agents worked from written handoff documents, planned before coding, and had hard stop rules for production. I ran the payment test scripts myself.',
            quote: 'Do NOT make any writes to prod without my explicit go-ahead in chat.',
        },
        terms: {
            title: 'In plain words',
            items: [
                ['Plan', 'What a person or an organization subscribes to. It sets what they can do, such as how many studies they can run.'],
                ['Seat', 'Permission for one more person to edit. A plan includes some editor seats, and adding an editor to a study uses one.'],
                ['AI credit', 'A budget that AI features draw from. Each AI request reserves credit first and settles after, from the right wallet: personal, organization or classroom.'],
            ],
        },
        clips: {
            type: 'lead',
            title: 'Watch an upgrade, end to end',
            items: [
                {
                    src: 'billing-stripe.mp4', poster: 'billing-stripe-poster.webp', w: 1600, h: 900,
                    name: 'Upgrading a demo organization from Free to Pro through Stripe Checkout',
                    caption: 'A fictional demo organization upgrades from Free to Pro in Stripe’s test sandbox, with Stripe’s published test card, so no real money moves. Prices, amounts and plan limits are hidden, and waits and card entry are sped up.',
                    chapters: [
                        [0, 'Billing page: on Free'],
                        [4, 'Choose a plan'],
                        [20, 'Stripe Checkout'],
                        [39, 'Payment confirmed: now on Pro'],
                        [46, 'Seats and AI budget'],
                        [58, 'AI usage'],
                    ],
                },
            ],
        },
    },
    {
        id: 'help',
        title: 'Help chat and help center',
        role: 'Sole author',
        summary: 'Answers only from the help articles, with sources.',
        chapter: 'Get help',
        tocTitle: 'Get help: help chat and help center',
        proofLine: 'All of the support chat, its prompts and its eval set are mine, and I built the help center, which covers every major feature. Routing scored 97.6% on a 334-question run.',
        decisions: [
            { step: 2, title: 'An eval set decides the launch', body: 'Before launch, the router had to score at least 95% on hundreds of labelled questions. It scored 97.6%.' },
            { step: 3, title: 'Some requests leave the AI path', body: 'Refunds, account deletion and privacy requests are the questions where a wrong guess costs the most trust. The chat doesn’t guess: it shows a contact card for our team at once.' },
            { step: 5, title: 'Every citation is checked', body: 'Every cited article is checked on the server against what was actually read, and anything else is removed. If the help center has no answer, the chat says so.' },
        ],
        link: { to: 'weekly', label: 'See the weekly help-center run', text: 'An agent keeps these articles in step with the product every week, and a person approves. This is why the chat stays right.' },
        lede: [
            'The in-app help chat answers how-to questions only from the official help articles, and links the one it used. If it can’t help, or only our team can do what you ask, it points you to our team.',
            'I also built the help center it reads from: the public site of how-to guides, with categories, search and screenshots. It covers every major feature of SCI, and an agent keeps it up to date every week.',
        ],
        diagram: {
            title: 'Every answer is checked against what was actually read',
            summary: 'A question from the browser goes to a router on our servers. Requests only our team can act on, such as refunds, get a contact card for our team. How-to questions use read and search tools over the help center articles. Citations are checked on the server against the pages actually read before the answer returns with a source link. When the chat can’t answer well, it shows the same contact card. A weekly agent run updates the help center.',
            lanes: APP_LANES,
            nodes: [
                { id: 'q', lane: 'b', row: 0, title: 'Question', lines: ['+ plan, seat, role'] },
                { id: 'router', lane: 's', row: 1, title: 'Router', lines: ['4 kinds'] },
                { id: 'llm', lane: 'd', row: 1, title: 'Language model', lines: ['sorts · answers'] },
                { id: 'human', lane: 'b', row: 2, title: 'Our team', lines: ['contact card'] },
                { id: 'tools', lane: 's', row: 2, title: 'Read · search', lines: ['fixed sequence'] },
                { id: 'hc', lane: 'd', row: 2, title: 'Help center', lines: ['articles'] },
                { id: 'cite', lane: 's', row: 3, title: 'Citation check', lines: ['only what was read'] },
                { id: 'ans', lane: 'b', row: 4, title: 'Answer', lines: ['+ source link'] },
                { id: 'weekly', lane: 'd', row: 4, title: 'Weekly run', lines: ['updates articles'] },
            ],
            edges: [
                { from: 'q', to: 'router', label: 'question', step: 1 },
                { from: 'router', to: 'llm', label: 'sort', step: 2, both: true },
                { from: 'router', to: 'human', label: 'needs our team', step: 3, turn: 'target' },
                { from: 'router', to: 'tools', label: 'how-to', step: 4 },
                { from: 'tools', to: 'hc', label: 'read', step: 4 },
                { from: 'tools', to: 'cite', label: '', step: 5 },
                { from: 'cite', to: 'ans', label: 'checked', step: 5 },
                { from: 'weekly', to: 'hc', label: 'rewrites', step: 6 },
            ],
            steps: [
                { n: 1, nodes: ['q'], title: 'A question comes in', body: 'The chat also gets account facts: plan, seat, role, and which study you are in.' },
                {
                    n: 2, nodes: ['router', 'llm'], title: 'Sort the question',
                    body: 'A router sorts it: small talk, needs a human, simple, or complex. A vocabulary map turns users’ words into SCI’s own terms.',
                    why: 'Before launch, the router had to score at least 95% on hundreds of labelled questions. It scored 97.6%.',
                },
                {
                    n: 3, nodes: ['router', 'human'], title: 'Some requests need our team', key: true,
                    body: 'Some things only our team can do, such as refunds, account deletion or privacy requests. The chat doesn’t guess. It shows a contact card at once: our Discord, or a pre-filled email with a reference ID (a code that lets the team find the conversation). There is no live transfer. A keyword backup rule catches these requests even if the sorting step fails.',
                    why: 'These are the questions where a wrong guess costs the most trust, so they leave the AI path entirely.',
                },
                {
                    n: 4, nodes: ['tools', 'hc'], title: 'Look it up',
                    body: 'Read and search tools fetch help articles. Complex questions follow a fixed, read-only sequence.',
                    why: 'Support only reads data. An agent loop exists to make writes safe, so a fixed sequence is simpler and enough.',
                },
                { n: 5, nodes: ['cite', 'ans'], title: 'Answer with checked sources', body: 'Every cited article is checked on the server against what was actually read. Anything else is removed. If the help center has no answer, or the answer is weak, the chat says so and shows the same contact card.' },
                {
                    n: 6, nodes: ['weekly', 'hc'], title: 'Keep the articles true',
                    body: 'Every week an agent reads the week’s merged changes, updates the articles users would notice, retakes screenshots, and opens one pull request for a person to review. The next part shows how.',
                    why: 'When an answer is wrong, the quick fix is to patch the AI’s instructions. But the instructions are shared by every question, so I fix the article when that is the cause.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'Users need answers inside SCI. A wrong answer about what SCI can do, or about billing, costs trust.' },
            { label: 'Where I started', text: 'I wrote the design first, with launch targets. Two models (Fable 5.2 and Opus 5.5) each built the chat from it. A third session that built neither reviewed both and found five issues, all fixed.' },
            { label: 'What changed', text: 'Replays showed the chat reading the help center’s silence as “SCI can’t do that”. I reproduced it, fixed it, and added a must-not-include check to the eval set.' },
            { label: 'The decision', text: '“It seems to work” is not a launch criterion. An eval set (401 labelled questions with known right answers) decides.' },
            { label: 'What’s next', text: 'Questions written from the docs make a router built from the same docs look better than it is. The next step is a held-out set of reviewed real conversations.' },
        ],
        results: {
            caption: 'Measured, fixed, re-measured: replays before and after the fix',
            rows: [
                ['Wrong “SCI can’t do that” answer', '5 of 5', '0 of 5'],
                ['Answers citing an expected help page', '47 of 49', '49 of 49'],
            ],
        },
        clips: {
            type: 'tabs',
            title: 'Ask the chat, then see where answers come from',
            label: 'Help clips',
            items: [
                {
                    tab: 'Help chat', src: 'help-chat.mp4', poster: 'help-chat-poster.webp', w: 1600, h: 900,
                    name: 'Help chat inside the graph editor: a how-to question, then a refund request',
                    caption: 'Help chat: inside the graph editor, a demo user asks “How do I add phase change lines?” The answer comes in three steps and cites its source, the article “Phases on a graph”. Then “I was charged twice and want a refund” gets no AI guess: a card says “This one needs our team.” and offers Discord or email. Live AI answers; the waits are sped up and the team’s address is blurred.',
                },
                {
                    tab: 'Help center', src: 'help-center.mp4', poster: 'help-center-poster.webp', w: 1280, h: 720,
                    name: 'Tour of the public help center',
                    caption: 'Help center: the public help center I built, which the chat reads from. The home page and its categories, search with live suggestions for “phase change”, the article “Phases on a graph”, and the “Real-time co-editing” article with a table of what each editor shows. Scrolling is sped up.',
                },
            ],
        },
    },
    {
        id: 'weekly',
        title: 'The weekly help-center run',
        role: 'I built it',
        summary: 'Every week an agent updates the help center from what shipped; a person approves.',
        proofLine: 'In the week shown here it covered 3 merged pull requests, edited 4 articles and retook 3 screenshots (1 still to do), and all 914 help-center tests passed. It never merges by itself.',
        decisions: [
            { step: 4, title: 'Facts come from the code on main', body: 'Pull request descriptions and commit messages show where to look; they do not prove anything. Every fact is checked in the code on main before it is written.' },
            { step: 5, title: 'Screenshots only from demo accounts', body: 'It drives Chrome on a local dev server, signed in as demo accounts. Demo accounts and fictional data keep real people’s data out of public screenshots.' },
            { step: 8, title: 'It never merges', body: 'The run never merges and never publishes. Nothing goes live until a person reviews and merges the pull request.' },
        ],
        link: { to: 'help', label: 'Back to the help chat', text: 'The help chat answers only from these articles. This run is why the chat stays right.' },
        lede: [
            'Products change every week. Screens get new controls, messages get new wording, and the help articles that describe them fall behind. The help chat answers only from those articles, so a stale article becomes a wrong answer.',
            'So every week an AI agent, Claude Code running headless (with nobody at the keyboard), reads what was merged, updates the articles a user would notice, retakes outdated screenshots in a real browser, and opens one pull request. It never merges. A person reviews and merges it.',
        ],
        diagram: {
            title: 'One weekly run, from the schedule to a person’s merge',
            summary: 'A launchd job on my Mac starts headless Claude Code with a 4-hour limit. It reads the pull requests merged to main since the last run, keeps the changes a user would notice that are live, checks the facts in the code on main and edits the articles. It drives Chrome on a local dev server with demo accounts to retake screenshots whose screens changed, runs the help-center tests and checks, and opens or adds to one pull request. A person reviews and merges it, and then the help chat answers from the updated articles.',
            width: 560,
            lanes: [
                { id: 'm', label: 'My Mac' },
                { id: 'r', label: 'Repo & PRs' },
                { id: 'b', label: 'Browser' },
                { id: 'p', label: 'People' },
            ],
            nodes: [
                { id: 'sched', lane: 'm', row: 0, title: 'Weekly schedule', lines: ['launchd job'] },
                { id: 'agent', lane: 'm', row: 1, title: 'Claude Code', lines: ['headless, 4 h max'] },
                { id: 'merged', lane: 'r', row: 1, title: 'Merged PRs', lines: ['since last run'] },
                { id: 'triage', lane: 'm', row: 2, title: 'Triage', lines: ['visible? live?'] },
                { id: 'code', lane: 'r', row: 2, title: 'Code on main', lines: ['facts checked here'] },
                { id: 'articles', lane: 'r', row: 3, title: 'Articles', lines: ['edited on a branch'] },
                { id: 'chrome', lane: 'b', row: 3, title: 'Chrome', lines: ['local dev server'] },
                { id: 'shots', lane: 'b', row: 4, title: 'Screenshots', lines: ['demo accounts only'] },
                { id: 'checks', lane: 'm', row: 4, title: 'Checks', lines: ['tests · nav · lint'] },
                { id: 'pr', lane: 'r', row: 5, title: 'Pull request', lines: ['one at a time'] },
                { id: 'review', lane: 'p', row: 5, title: 'A person', lines: ['reviews · merges'] },
                { id: 'live', lane: 'b', row: 6, title: 'Help center', lines: ['the chat reads it'] },
            ],
            edges: [
                { from: 'sched', to: 'agent', label: 'starts', step: 1 },
                { from: 'agent', to: 'merged', label: 'reads', step: 2 },
                { from: 'agent', to: 'triage', label: 'each change', step: 3 },
                { from: 'triage', to: 'code', label: 'check', step: 4 },
                { from: 'code', to: 'articles', label: 'edit', step: 4 },
                { from: 'articles', to: 'chrome', label: 'retake', step: 5 },
                { from: 'chrome', to: 'shots', label: 'changed only', step: 5 },
                { from: 'shots', to: 'checks', label: 'then', step: 6 },
                { from: 'checks', to: 'pr', label: 'passed', step: 7 },
                { from: 'pr', to: 'review', label: 'asks', step: 8 },
                { from: 'review', to: 'live', label: 'merges', step: 8 },
            ],
            steps: [
                {
                    n: 1, nodes: ['sched', 'agent'], title: 'It starts by itself every week',
                    body: 'A launchd job (the scheduler built into macOS) on my Mac starts Claude Code in headless mode. A hard limit stops the run after 4 hours.',
                    why: 'Nobody can answer a question during a headless run, so it never stops to ask. Anything it would ask goes into the pull request as a question for the reviewer, and the run carries on with the safe choice.',
                },
                {
                    n: 2, nodes: ['agent', 'merged'], title: 'It reads the week’s merged changes',
                    body: 'It reads every pull request merged to main since the last change it processed, with its diff (git and the GitHub CLI, gh).',
                    why: 'Git history is the changelog. Nobody has to remember to tell the docs that something changed.',
                },
                {
                    n: 3, nodes: ['triage'], title: 'It keeps only what a user would notice',
                    body: 'For each change it asks two questions: would a user notice it, and is it live in production? Work behind a feature flag that is off is left out, and so are internal changes such as tests or refactors.',
                    why: 'The help center describes what the product does today, for the people using it.',
                },
                {
                    n: 4, nodes: ['code', 'articles'], title: 'It checks the facts in the code, then edits', key: true,
                    body: 'It edits the affected articles on a help-center branch. Every fact is checked in the code on main before it is written.',
                    why: 'Pull request descriptions and commit messages show where to look; they do not prove anything. The code on main is what users actually get.',
                },
                {
                    n: 5, nodes: ['chrome', 'shots'], title: 'It retakes screenshots in a real browser',
                    body: 'It drives Chrome (through Claude in Chrome) on a local dev server, signed in as demo accounts through a dev-only sign-in link, never a real account and never by typing a password. A screenshot is retaken only when its screen changed.',
                    why: 'Demo accounts and fictional data keep real people’s data out of public screenshots. Retaking only changed screens keeps the review small.',
                },
                {
                    n: 6, nodes: ['checks'], title: 'It runs the checks',
                    body: 'Before it proposes anything, it runs the help-center tests, a navigation check and a screenshot check. In the week shown below, all 914 help-center tests passed.',
                },
                {
                    n: 7, nodes: ['pr'], title: 'It opens one pull request',
                    body: 'It opens one pull request, or adds to the one already open. The description has a preflight table, a triage table (what each merged change means for the help center) and questions for the reviewer.',
                    why: 'One open help-center pull request at a time, so the reviewer always reads one place.',
                },
                {
                    n: 8, nodes: ['review', 'live'], title: 'A person merges it, and the chat reads it',
                    body: 'The run never merges and never publishes. Nothing goes live until a person reviews and merges the pull request. Then the help chat answers from the updated articles.',
                    why: 'Agents do the work, code enforces the rules, a person approves: the same rule as the rest of my workflow.',
                },
            ],
        },
        journey: [
            { label: 'The problem', text: 'The docs drift from the product. Each week, merged changes reword screens and add controls, and the articles fall behind. The help chat answers from those articles, so it would repeat what they say, even when they are out of date.' },
            { label: 'The solution', text: 'A scheduled agent does the update work every week: it reads what merged, edits only what a user would notice, checks facts in the code, retakes changed screenshots on demo accounts, and asks for review in one pull request.' },
            { label: 'When time runs out', text: 'Runs have a 4-hour hard limit, and one scheduled run did hit it and was stopped. The run writes text first and takes screenshots last, so a long week runs out of time on screenshots, not on text. Screenshots it could not take are left for the next run.' },
            { label: 'One real week', text: 'The run shown on this page covered 3 merged pull requests. It edited 4 articles, retook 3 screenshots (one more is still to do), and all 914 help-center tests passed.' },
            { label: 'The result', text: 'The help center stays in step with what shipped, so the chat answers from current articles. A person still approves every change.' },
        ],
        terms: {
            title: 'In plain words',
            items: [
                ['Headless', 'Running with nobody at the keyboard. The agent can’t ask questions, so it writes them down for the reviewer.'],
                ['launchd', 'The scheduler built into macOS. It starts the run each week.'],
                ['Pull request', 'A proposed change that a person reviews before it goes live.'],
                ['Feature flag', 'A switch that keeps unfinished work hidden from users.'],
                ['Demo account', 'A test login with fictional data, used for screenshots instead of a real person’s account.'],
            ],
        },
        weekly: {
            terminal: {
                src: 'weekly-run-terminal.mp4', poster: 'weekly-run-terminal-poster.webp', w: 1920, h: 1080, dark: true, badge: 'Replay of real logs',
                name: 'Terminal replay of one weekly run',
                caption: 'Real log lines from one weekly run, replayed: it starts the dev server, lists the week’s 3 merged changes, retakes three screenshots and runs the tests. Excerpted and sped up. Paths, numbers and other identifiers are covered by gray bars.',
            },
            pairs: {
                title: 'Old screenshot, then the one the run retook',
                label: 'Screenshot',
                items: [
                    {
                        key: 'move-a-study', label: 'Move a study', w: 1920, h: 1080,
                        before: 'weekly-pair-move-a-study-before.webp', after: 'weekly-pair-move-a-study-after.webp',
                        beforeAlt: 'Before: a study’s Settings page. The Workspace section shows only the button “Move out to Northfield University”.',
                        afterAlt: 'After, retaken: the same Settings page with a new “Move to another workspace” control, a workspace picker and a “Review move” button.',
                        caption: 'A new “Move to another workspace” control shipped, so the run retook the Settings screenshot and updated its alt text.',
                    },
                    {
                        key: 'edit-permissions', label: 'Edit permissions', w: 1920, h: 1080,
                        before: 'weekly-pair-edit-permissions-before.webp', after: 'weekly-pair-edit-permissions-after.webp',
                        beforeAlt: 'Before: the study protocol seen by a collaborator. The read-only note says “Edit IRB materials is turned off for you in this study, so this area is read-only.”',
                        afterAlt: 'After, retaken: the same page. The note now says “IRB materials are turned off for you in this study.”',
                        caption: 'The product reworded the read-only note, so the run retook the screenshot as the demo collaborator and quoted the new wording in the article.',
                    },
                    {
                        key: 'transfer-ownership', label: 'Transfer ownership', w: 1920, h: 1080,
                        before: 'weekly-pair-transfer-ownership-before.webp', after: 'weekly-pair-transfer-ownership-after.webp',
                        beforeAlt: 'Before: the Ownership section of a study’s settings, ending “Only the owner can delete a study or transfer it.”',
                        afterAlt: 'After, retaken: the Ownership section gained a sentence: “If the owner leaves the organization, its owners and admins can transfer it.”',
                        caption: 'The Ownership text gained a sentence, so the run retook the Settings screenshot.',
                    },
                ],
            },
            diffs: {
                label: 'Article',
                badge: 'From the real pull request',
                caption: 'A word-level diff of one article the run edited, “Per-collaborator edit permissions”, re-rendered from its pull request without file paths. Struck-through red text was removed; underlined green text was added.',
                options: [
                    { src: 'weekly-article-diff.webp', label: 'Edit permissions', w: 1920, h: 1080, alt: 'Article “Per-collaborator edit permissions”, section “What the Editor sees”, before and after. Removed: “permission,”, “Edit IRB”, “is”, “study, so this area is read-only.” Added: “area,”, “IRB”, “are”, “study.”' },
                ],
            },
            pr: {
                label: 'Pull request',
                badge: 'Re-rendered',
                caption: 'The run’s one pull request, waiting for a person: Open, waiting for review, not merged. Its preflight, the triage of the week’s merged changes, the screenshots and the checks (914 of 914 help-center tests). A clean re-render of the real description, with no numbers, branch, organization or repository names, and wording trimmed.',
                options: [
                    { src: 'weekly-pr-overview.webp', label: 'Overview', w: 1920, h: 1080, alt: 'Pull request “Help center: 2026-11-16 – 2026-11-23”, Open, waiting for review, not merged. Sections: Preflight (checkout clean, dev server up, all 7 demo accounts sign in, Chrome profiles ready), Triage of three merged changes and what each changed in the help center, Screenshots (three retaken, one still owed), Checks (help-center tests 914/914, support tests 191/191, nav check clean, capture lint exit 0), and a box “Waiting for a person to approve”.' },
                ],
            },
        },
    },
    {
        id: 'agents',
        title: 'How I work with agents',
        role: 'My workflow',
        summary: 'Agents do the work, code enforces the rules, a person approves.',
        proofLine: 'So far: more than 200 findings logged, 40 fixed in one batch, and a reviewer agent that sent back 7 of the first 16 fixes.',
        decisions: [
            { step: 3, title: 'Agents fix in parallel, test first', body: 'Several agents each fix one finding, test first, in separate copies of the code (git worktrees). One batch fixed 40 findings plus 5 follow-ups.' },
            { step: 4, title: 'Rules live in code, not in instructions', body: 'Instructions to an AI can be ignored; a failing build can’t. The code-checker blocks any AI call that skips billing. A CI check blocks any new outside service that is missing from the legal register.' },
            { step: 5, title: 'A reviewer agent checks, then a person approves', body: 'A reviewer agent reads each fix against the original bug report. In the first batch it sent back 7 of 16 “done” fixes, and those were redone. Nothing ships until a person signs off.' },
        ],
        lede: [
            'I’ve used Claude Code, an AI coding agent, since my first week. Today most of my commits are written by agents I direct.',
            'More output could also mean more AI-generated mess. So I treat my workflow like a product, and I build the checks the agents’ work has to pass. The loop below is how our two-person team keeps this much work reviewable.',
        ],
        diagram: {
            title: 'The loop: agents do the work, code enforces the rules, a person approves',
            summary: 'Agents find bugs and log each as a finding. People decide Fix, Later or Remove. Fix agents work in parallel in separate copies of the code, test first. Automatic checks and a reviewer agent check each fix against its bug report and can send it back. A person approves. Every week a docs agent updates the help center and opens one review request.',
            lanes: [
                { id: 'a', label: 'Agents' },
                { id: 'c', label: 'Code checks' },
                { id: 'p', label: 'People' },
            ],
            nodes: [
                { id: 'find', lane: 'a', row: 0, title: 'Find', lines: ['log each finding'] },
                { id: 'decide', lane: 'p', row: 1, title: 'Decide', lines: ['Fix · Later · Remove'] },
                { id: 'fix', lane: 'a', row: 2, title: 'Fix in parallel', lines: ['git worktrees'] },
                { id: 'checks', lane: 'c', row: 3, title: 'Automatic checks', lines: ['tests · lint · CI'] },
                { id: 'review', lane: 'a', row: 4, title: 'Reviewer agent', lines: ['fix vs. bug report'] },
                { id: 'approve', lane: 'p', row: 5, title: 'Approve', lines: ['a person signs off'] },
                { id: 'docs', lane: 'a', row: 6, title: 'Docs agent', lines: ['every week'] },
            ],
            edges: [
                { from: 'find', to: 'decide', label: '200+ findings', step: 2 },
                { from: 'decide', to: 'fix', label: 'Fix', step: 3 },
                { from: 'fix', to: 'checks', label: 'every change', step: 4 },
                { from: 'checks', to: 'review', label: 'pass', step: 5 },
                { from: 'review', to: 'fix', label: 'sent back', step: 5, dx: -22, back: true },
                { from: 'review', to: 'approve', label: 'verified', step: 6 },
                { from: 'approve', to: 'docs', label: 'merged', step: 7 },
            ],
            steps: [
                { n: 1, nodes: ['find'], title: 'Find', body: 'Agents walk the product and log each bug or question as a numbered finding, with evidence. Over 200 so far.' },
                { n: 2, nodes: ['decide'], title: 'Decide', body: 'Each finding is a row in the team’s shared list. People mark it Fix, Later or Remove.' },
                {
                    n: 3, nodes: ['fix'], title: 'Fix in parallel',
                    body: 'Several agents each fix one finding, test first, in separate copies of the code (git worktrees). An integrator combines their commits. One batch fixed 40 findings plus 5 follow-ups.',
                },
                {
                    n: 4, nodes: ['checks'], title: 'Code enforces the rules', key: true,
                    body: 'Tests, a custom code-checker and CI checks run on every change.',
                    why: 'Instructions to an AI can be ignored; a failing build can’t. The code-checker blocks any AI call that skips billing. A CI check blocks any new outside service that is missing from the legal register.',
                },
                {
                    n: 5, nodes: ['review', 'fix'], title: 'A reviewer agent checks each fix',
                    body: 'A reviewer agent reads each fix against the original bug report. In the first batch it sent back 7 of 16 “done” fixes, and those were redone.',
                    why: 'Agents need a check too.',
                },
                { n: 6, nodes: ['approve'], title: 'A person approves', body: 'Nothing ships until a person signs off.' },
                { n: 7, nodes: ['docs'], title: 'Docs keep up', body: 'Every week a docs agent updates the help center from the week’s changes and opens one review request for a person (part 7).' },
            ],
        },
        journey: [
            { label: 'The problem', text: 'Agents write code fast. Without checks, more output can mean more mess.' },
            { label: 'Where I started', text: 'Claude Code from my first week, with a daily log of every change and decision.' },
            { label: 'What changed', text: 'Each time something broke, I added a step: plans approved before code, parallel copies, a knowledge base mined from session logs, plan interrogation, checkpoints.' },
            { label: 'The decision', text: 'Rules live in code, not in instructions. Agents do the work, code enforces the rules, a person approves.' },
            { label: 'The result', text: 'About 50 commits a month in 2025, 394 in November 2026. Commits with tests went from 0% to 71%.' },
        ],
    }
]

// Monthly record, July 2025 to November 2026 (November counted through the 25th).
export const record = {
    months: ['Jul 2025', 'Aug 2025', 'Sep 2025', 'Oct 2025', 'Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026'],
    short: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
    commits: [16, 52, 73, 55, 46, 65, 92, 89, 91, 76, 93, 102, 100, 151, 170, 166, 394],
    withTests: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 23, 81, 114, 82, 278],
}

// Workflow upgrades: [month index, day, name, what, why]
export const upgrades = [
    [0, 21, 'Claude Code and daily logs', 'Claude Code from my first week, with a daily log of every change and decision.', 'Every day’s work can be reproduced and reviewed.'],
    [3, 13, 'Logger sub-agent', 'A helper agent writes the log while the main agent works.', 'The record keeps itself while the main agent stays on task.'],
    [6, 30, 'Plan, then build', 'Plans are approved first, then built in a fresh session.', 'I review the approach before any code is written.'],
    [7, 3, 'Parallel copies', 'A script creates separate copies of the code (git worktrees) with settings and rules included.', 'Several features move at once without agents colliding.'],
    [7, 24, 'Logs become knowledge', 'Session logs are mined into a searchable base of lessons, now about 937 notes.', 'A mistake gets written down once and not repeated.'],
    [11, 3, 'Plan interrogation', 'An agent cross-examines my plan into a numbered list of decisions before any code.', 'Unclear requirements surface before building, not after.'],
    [12, 31, 'Orchestrator and checkpoints', 'One coordinating agent, one sub-agent per phase, and a stop whenever tests fail.', 'Large builds, like an 11-phase co-editor, without losing control.'],
    [13, 6, 'Unattended runs', 'Agents run on a schedule, checked by their output files, not exit codes.', 'Recurring work happens without me at the keyboard.'],
    [13, 19, 'Rules in code', 'A custom code-checker and CI checks enforce rules that agents cannot ignore.', 'Instructions can be ignored; a failing build can’t.'],
    [14, 24, 'Automatic redaction', 'Saved session logs are scrubbed of secrets by default before they sync.', 'Secrets never reach synced logs.'],
    [15, 23, 'Weekly docs agent', 'A weekly agent updates the help center from the week’s changes and opens one review request.', 'The docs stay true to the code, with a person still approving.'],
    [16, 5, 'Fix agents and a reviewer', 'Parallel fix agents, an integrator, and a reviewer agent checking each fix.', 'The reviewer sent back 7 of 16 “done” fixes. Agents need a check.'],
]

export const quotes = [
    { text: 'Read that tracker first, verify the claims, then plan before editing. Settle the DELETE policy question with me before coding.', when: 'September 2026, to an agent' },
    { text: 'If we are going to have a per-person ceiling, what is the point of having a shared pool of AI credit?', when: 'August 2026, questioning a billing design' },
    { text: 'Isn’t it better to update the article instead of the prompt? The prompt is shared across all the questions.', when: 'November 2026' },
]
