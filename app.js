import express from 'express';
import http from 'http';
import { Server as SocketIO } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIO(server);

// Express configuration
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Global state object
let state = {
  players: [],
  teams: [],
  assignments: {}, // player -> team mapping
  fixtures: [],
  pointsTable: [],
  currentPlayerIndex: 0,
  draftComplete: false,
  tournamentStarted: false
};

// Helper functions
function shuffle(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function generateRoundRobin(teams) {
  const fixtures = [];
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      fixtures.push({
        id: `${i}-${j}`,
        teamA: teams[i],
        teamB: teams[j],
        scoreA: null,
        scoreB: null,
        penaltyA: null,
        penaltyB: null,
        penalties: false,
        completed: false
      });
    }
  }
  return fixtures;
}

function updatePointsTable() {
  const table = Object.keys(state.assignments).map(player => {
    const team = state.assignments[player];
    return {
      player,
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0
    };
  });

  // Calculate stats from completed fixtures
  state.fixtures.forEach(fixture => {
    if (fixture.completed) {
      const playerA = Object.keys(state.assignments).find(p => state.assignments[p] === fixture.teamA);
      const playerB = Object.keys(state.assignments).find(p => state.assignments[p] === fixture.teamB);
      
      const teamAStats = table.find(t => t.player === playerA);
      const teamBStats = table.find(t => t.player === playerB);

      teamAStats.played++;
      teamBStats.played++;
      teamAStats.goalsFor += fixture.scoreA;
      teamAStats.goalsAgainst += fixture.scoreB;
      teamBStats.goalsFor += fixture.scoreB;
      teamBStats.goalsAgainst += fixture.scoreA;

      if (fixture.penalties) {
        // Penalties: winner gets 2, loser gets 1 (scores must be equal for penalties)
        if (fixture.penaltyA > fixture.penaltyB) {
          teamAStats.won++;
          teamAStats.points += 2;
          teamBStats.lost++;
          teamBStats.points += 1;
        } else {
          teamBStats.won++;
          teamBStats.points += 2;
          teamAStats.lost++;
          teamAStats.points += 1;
        }
      } else {
        // Regular time
        if (fixture.scoreA > fixture.scoreB) {
          teamAStats.won++;
          teamAStats.points += 3;
          teamBStats.lost++;
        } else if (fixture.scoreA < fixture.scoreB) {
          teamBStats.won++;
          teamBStats.points += 3;
          teamAStats.lost++;
        } else {
          teamAStats.drawn++;
          teamAStats.points += 1;
          teamBStats.drawn++;
          teamBStats.points += 1;
        }
      }
    }
  });

  // Calculate goal difference and sort
  table.forEach(team => {
    team.goalDifference = team.goalsFor - team.goalsAgainst;
  });

  table.sort((a, b) => {
    if (a.points !== b.points) return b.points - a.points;
    if (a.goalDifference !== b.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });

  state.pointsTable = table;
}

// Logo fetching utility with team mappings
const teamLogoMappings = {
  'Real Madrid': 'real-madrid',
  'FC Barcelona': 'fc-barcelona',
  'Barcelona': 'fc-barcelona',
  'Atletico Madrid': 'atletico-madrid',
  'Manchester United': 'manchester-united',
  'Manchester City': 'manchester-city',
  'Liverpool': 'liverpool',
  'Arsenal': 'arsenal',
  'Chelsea': 'chelsea',
  'Tottenham Hotspur': 'tottenham-hotspur',
  'Tottenham': 'tottenham-hotspur',
  'Newcastle United': 'newcastle-united',
  'Newcastle': 'newcastle-united',
  'Bayern Munich': 'bayern-munich',
  'Borussia Dortmund': 'borussia-dortmund',
  'RB Leipzig': 'rb-leipzig',
  'Paris Saint-Germain': 'paris-saint-germain',
  'PSG': 'paris-saint-germain',
  'Olympique Marseille': 'olympique-marseille',
  'Marseille': 'olympique-marseille',
  'Olympique Lyon': 'olympique-lyon',
  'Lyon': 'olympique-lyon',
  'Juventus': 'juventus',
  'AC Milan': 'ac-milan',
  'Milan': 'ac-milan',
  'Inter Milan': 'inter-milan',
  'Inter': 'inter-milan',
  'Napoli': 'napoli',
  'AS Roma': 'as-roma',
  'Roma': 'as-roma',
  'Sevilla': 'sevilla',
  'Valencia': 'valencia',
  'Ajax': 'ajax',
  'PSV Eindhoven': 'psv-eindhoven',
  'PSV': 'psv-eindhoven',
  'Feyenoord': 'feyenoord',
  'Benfica': 'benfica',
  'Porto': 'porto',
  'Sporting CP': 'sporting-cp',
  'Sporting': 'sporting-cp',
  'Celtic': 'celtic',
  'Rangers': 'rangers',
  'Shakhtar Donetsk': 'shakhtar-donetsk',
  'Galatasaray': 'galatasaray',
  'Fenerbahçe': 'fenerbahce',
  'Boca Juniors': 'boca-juniors',
  'River Plate': 'river-plate',
  'Flamengo': 'flamengo',
  'Palmeiras': 'palmeiras',
  'Santos FC': 'santos-fc',
  'Santos': 'santos-fc',
  'Club América': 'club-america',
  'América': 'club-america',
  'Monterrey': 'monterrey',
  'LA Galaxy': 'la-galaxy',
  'Inter Miami': 'inter-miami',
  'Seattle Sounders': 'seattle-sounders',
  'Toronto FC': 'toronto-fc',
  'New York City FC': 'new-york-city-fc',
  'NYCFC': 'new-york-city-fc',
  'Chicago Fire': 'chicago-fire',
  'Al Hilal': 'al-hilal',
  'Al Nassr': 'al-nassr',
  'Guangzhou FC': 'guangzhou-fc'
};

async function getTeamLogo(teamName) {
  try {
    // First try to get from our team mappings
    const mappedName = teamLogoMappings[teamName];
    if (mappedName) {
      return `/logos/${mappedName}.png`;
    }
    
    // Try Clearbit as fallback
    const cleanName = teamName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
    const clearbitUrl = `https://logo.clearbit.com/${cleanName}.com`;
    
    const response = await axios.get(clearbitUrl, { timeout: 3000 });
    if (response.status === 200) {
      return clearbitUrl;
    }
  } catch (error) {
    // Fallback to local logo with slug
    const slug = teamName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return `/logos/${slug}.png`;
  }
  
  // Final fallback
  return `/logos/default.png`;
}

// Routes
app.get('/', (req, res) => {
  res.render('index');
});

app.post('/draft', (req, res) => {
  const { players, teams } = req.body;
  
  // Reset state
  state = {
    players: shuffle(players.filter(p => p.trim())), // Randomize player order
    teams: teams.filter(t => t.trim()),
    assignments: {},
    fixtures: [],
    pointsTable: [],
    currentPlayerIndex: 0,
    draftComplete: false,
    tournamentStarted: false
  };

  if (state.players.length !== 4) {
    return res.redirect('/?error=Need exactly 4 players');
  }
  
  if (state.teams.length < 4) {
    return res.redirect('/?error=Need at least 4 teams');
  }

  // Shuffle teams for draft
  state.teams = shuffle(state.teams);
  
  res.redirect('/draft');
});

app.get('/draft', async (req, res) => {
  if (state.players.length === 0) {
    return res.redirect('/');
  }

  // Get logos for teams
  const teamsWithLogos = await Promise.all(
    state.teams.map(async (team) => ({
      name: team,
      logo: await getTeamLogo(team)
    }))
  );

  res.render('draft', {
    players: state.players,
    teams: teamsWithLogos,
    assignments: state.assignments,
    currentPlayer: state.players[state.currentPlayerIndex],
    draftComplete: state.draftComplete
  });
});

app.post('/pick-team', async (req, res) => {
  const { teamIndex } = req.body;
  
  if (state.draftComplete || !state.teams[teamIndex]) {
    return res.json({ error: 'Invalid pick' });
  }

  const currentPlayer = state.players[state.currentPlayerIndex];
  const selectedTeam = state.teams[teamIndex];
  
  // Assign team to player
  state.assignments[currentPlayer] = selectedTeam;
  
  // Remove team from available teams
  state.teams.splice(teamIndex, 1);
  
  // Move to next player
  state.currentPlayerIndex++;
  
  // Check if draft is complete
  if (state.currentPlayerIndex >= state.players.length) {
    state.draftComplete = true;
  } else {
    // Shuffle remaining teams for next player
    state.teams = shuffle(state.teams);
  }

  res.json({ 
    success: true, 
    selectedTeam,
    currentPlayer,
    draftComplete: state.draftComplete 
  });
});

app.post('/start-tournament', (req, res) => {
  if (!state.draftComplete) {
    return res.redirect('/draft');
  }

  // Generate fixtures
  const assignedTeams = Object.values(state.assignments);
  state.fixtures = generateRoundRobin(assignedTeams);
  state.tournamentStarted = true;
  
  // Initialize points table
  updatePointsTable();
  
  res.redirect('/tournament');
});

app.get('/tournament', async (req, res) => {
  if (!state.tournamentStarted) {
    return res.redirect('/');
  }

  // Get logos for fixtures
  const fixturesWithLogos = await Promise.all(
    state.fixtures.map(async (fixture) => ({
      ...fixture,
      teamALogo: await getTeamLogo(fixture.teamA),
      teamBLogo: await getTeamLogo(fixture.teamB)
    }))
  );

  res.render('tournament', {
    fixtures: fixturesWithLogos,
    pointsTable: state.pointsTable,
    assignments: state.assignments
  });
});

app.post('/log-result', (req, res) => {
  try {
    const { fixtureId, scoreA, scoreB, penalties, penaltyA, penaltyB } = req.body;
    
    console.log('Received result submission:', { fixtureId, scoreA, scoreB, penalties, penaltyA, penaltyB });
    
    const fixture = state.fixtures.find(f => f.id === fixtureId);
    if (!fixture) {
      return res.json({ error: 'Fixture not found' });
    }

    fixture.scoreA = parseInt(scoreA);
    fixture.scoreB = parseInt(scoreB);
    fixture.penalties = penalties === 'on' || penalties === true;
    
    if (fixture.penalties) {
      fixture.penaltyA = parseInt(penaltyA);
      fixture.penaltyB = parseInt(penaltyB);
      
      // Validate penalty scores
      if (isNaN(fixture.penaltyA) || isNaN(fixture.penaltyB)) {
        return res.json({ error: 'Penalty scores required when penalties are selected' });
      }
      
      // Ensure regular time scores are equal for penalties
      if (fixture.scoreA !== fixture.scoreB) {
        return res.json({ error: 'Regular time scores must be equal for penalty shootout' });
      }
      
      // Ensure penalty scores are different (someone must win)
      if (fixture.penaltyA === fixture.penaltyB) {
        return res.json({ error: 'Penalty scores must be different (someone must win)' });
      }
    }
    
    fixture.completed = true;

    // Update points table
    updatePointsTable();

    // Emit update to all connected clients
    io.emit('tableUpdated', {
      pointsTable: state.pointsTable,
      fixture: fixture
    });

    console.log('Result logged successfully for fixture:', fixtureId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error in /log-result:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Socket.IO
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;

// Check if port is available and start server
server.listen(PORT, () => {
  console.log(`🚀 FIFA Tournament app running on http://localhost:${PORT}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`❌ Port ${PORT} is already in use. Trying port ${PORT + 1}...`);
    server.listen(PORT + 1, () => {
      console.log(`🚀 FIFA Tournament app running on http://localhost:${PORT + 1}`);
    });
  } else {
    console.error('❌ Server error:', err);
  }
});
