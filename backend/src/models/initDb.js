import { db } from '../config/db.js';

export async function initializeDatabase() {
  const existingTrip = await db.get('TripDetails', 'araku-2026');
  if (!existingTrip) {
    await db.put('TripDetails', {
      tripId: 'araku-2026',
      title: 'ARAKU ADVENTURE 2026',
      tagline: 'ONE GANG. ONE JOURNEY. A MILLION MEMORIES.',
      subtitle: 'One Trip. One Gang. Unlimited Memories.',
      destination: 'Araku Valley, Andhra Pradesh',
      origin: '',
      startDate: '',
      endDate: '',
      totalBudgetTarget: 0,
      accommodation: '',
      transportMode: '',
      forceMemoriesMode: false,
      announcements: [],
      playlist: [],
      emergencyContacts: [],
      updatedAt: new Date().toISOString(),
    });
  }

  const existingGames = await db.list('Games');
  if (existingGames.length === 0) {
    const games = [
      { gameId: 'truth-or-dare', name: 'Truth or Dare', icon: 'Flame', category: 'Party', minPlayers: 2, description: 'Spin the wheel & face truths or daring valley challenges.' },
      { gameId: 'never-have-i-ever', name: 'Never Have I Ever', icon: 'Hand', category: 'Social', minPlayers: 2, description: 'Live gang voting & scoreboard across devices.' },
      { gameId: 'who-knows-me-best', name: 'Who Knows Me Best?', icon: 'HeartHandshake', category: 'Friends Trivia', minPlayers: 2, description: 'Multiple-choice questions about group members with automatic scoring.' },
      { gameId: 'guess-the-friend', name: 'Guess the Friend', icon: 'UserSearch', category: 'Photo Mystery', minPlayers: 2, description: 'Upload funny or childhood photos and guess who is in the picture.' },
      { gameId: 'spin-the-wheel', name: 'Spin the Wheel', icon: 'Disc3', category: 'Roulette', minPlayers: 1, description: 'Spin for random Friends, Challenges, Food, Activities, or custom slices.' },
      { gameId: 'would-you-rather', name: 'Would You Rather?', icon: 'Scale', category: 'Debate', minPlayers: 2, description: 'Pick between two options and watch live gang percentages.' },
      { gameId: 'araku-quiz', name: 'Araku Quiz', icon: 'MountainSnow', category: 'Trivia', minPlayers: 1, description: 'Custom trivia about Araku Valley, Andhra tourism, and your gang.' },
      { gameId: 'mafia-werewolf', name: 'Mafia / Werewolf', icon: 'MoonStar', category: 'Hidden Role', minPlayers: 4, description: 'Secret roles, night actions, doctor saves, detective checks & day voting.' },
      { gameId: 'memory-challenge', name: 'Memory Challenge', icon: 'Brain', category: 'Visual Recall', minPlayers: 1, description: 'Inspect a trip photo for 6 seconds, then answer detail questions.' },
      { gameId: 'dumb-charades', name: 'Dumb Charades', icon: 'Clapperboard', category: 'Acting', minPlayers: 2, description: 'Act out movies from your custom deck before the 60s timer hits zero.' },
    ];
    for (const g of games) {
      await db.put('Games', g);
    }
  }
}
