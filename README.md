# FIFA Tournament App ⚽

A Node.js web application for organizing FIFA tournaments with team drafting and live scoring.

## Features

- **Team Draft System**: Deal-or-No-Deal style random team selection for 4 players
- **Round-Robin Tournament**: Automatic fixture generation for 6 matches
- **Live Scoring**: Real-time score logging with penalty shootout support
- **Points Table**: Auto-updating league table with live WebSocket updates
- **Responsive Design**: Works on desktop and mobile devices (4x2 grid on desktop, 2x4 on mobile)
- **Zero Database**: All data kept in memory for simplicity
- **Professional Team Icons**: Pre-configured icons for 50+ popular football clubs
- **Shuffling Animation**: Visual feedback during team selection process

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run the application:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:3000`

## How to Use

### 1. Setup Phase
- Enter 4 player names
- Configure 4-8 club teams (pre-filled with popular clubs)
- Click "Launch Draft"

### 2. Draft Phase
- Each player takes turns selecting from 8 mystery cases
- Cases reveal club teams when clicked
- Teams are randomly shuffled after each pick with visual animation
- Player order is randomized at the start of the draft

### 3. Tournament Phase
- Round-robin format generates 6 fixtures automatically
- Log match results with separate penalty shootout scoring
- Points table updates live for all connected users
- Penalty matches require equal regular time scores plus penalty scores

## Scoring System

- **Win**: 3 points
- **Draw**: 1 point each
- **Loss**: 0 points
- **Penalty Shootout**: Winner gets 2 points, loser gets 1 point

## Tech Stack

- **Backend**: Node.js, Express
- **Frontend**: EJS templates, vanilla JavaScript
- **Real-time**: Socket.IO
- **Styling**: Custom CSS with glass-morphism design
- **Logos**: Clearbit API with local fallbacks

## Project Structure

```
fifa-tournament/
├── package.json
├── app.js              # Express server + Socket.IO logic
├── public/
│   ├── css/styles.css  # Styling and responsive design
│   └── logos/          # Fallback team logos
└── views/              # EJS templates
    ├── index.ejs       # Team setup page
    ├── draft.ejs       # Draft selection page
    ├── tournament.ejs  # Tournament and scoring page
    └── partials/
        └── header.ejs  # Shared header
```

## Scripts

- `npm start` - Run in production mode
- `npm run dev` - Run with nodemon for development

## API Endpoints

- `GET /` - Setup page
- `POST /draft` - Initialize draft
- `GET /draft` - Draft page
- `POST /pick-team` - Select team during draft
- `POST /start-tournament` - Begin tournament
- `GET /tournament` - Tournament page
- `POST /log-result` - Submit match result

## WebSocket Events

- `tableUpdated` - Broadcast updated points table to all clients

## Customization

### Adding Team Logos
The app includes pre-configured logos for 50+ popular football clubs including:
- **Premier League**: Real Madrid, Barcelona, Manchester United, Manchester City, Liverpool, Arsenal, Chelsea, etc.
- **European Clubs**: Bayern Munich, Juventus, PSG, Ajax, Benfica, etc.
- **International**: Boca Juniors, River Plate, Al Hilal, LA Galaxy, etc.

To add custom team logos:
1. Add PNG/SVG files to `public/logos/`
2. Use team name as filename (lowercase, hyphenated)
3. Example: "Manchester United" → `manchester-united.png`
4. Update the `teamLogoMappings` object in `app.js` for exact name matching

### Default Teams
The starter page comes pre-filled with 8 popular teams:
1. Real Madrid
2. Barcelona
3. Atletico Madrid
4. Arsenal
5. Liverpool
6. Manchester City
7. Bayern Munich
8. PSG

Users can modify these teams before starting the draft.

### Styling
Modify `public/css/styles.css` for custom themes:
- Dark slate background: `--bg-dark`
- Accent green: `--accent`
- Glass-morphism cards: `--bg-card`

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## License

MIT License - feel free to modify and distribute!
