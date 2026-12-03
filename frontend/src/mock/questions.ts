import type { PlayerQuestion } from '../types/question'

/** Server-side question: includes the answer. Never sent to players as-is. */
export interface MockQuestion extends PlayerQuestion {
  correctIndex: number
}

// "World Capitals" (room QZ4K7P). Later these come from the database.
export const mockQuestions: MockQuestion[] = [
  { id: 1, text: 'What is the capital of Japan?', options: ['Osaka', 'Kyoto', 'Tokyo', 'Hiroshima'], correctIndex: 2 },
  { id: 2, text: 'What is the capital of Brazil?', options: ['São Paulo', 'Rio de Janeiro', 'Salvador', 'Brasília'], correctIndex: 3 },
  { id: 3, text: 'What is the capital of Italy?', options: ['Rome', 'Milan', 'Naples', 'Venice'], correctIndex: 0 },
  { id: 4, text: 'What is the capital of Australia?', options: ['Sydney', 'Canberra', 'Melbourne', 'Perth'], correctIndex: 1 },
  { id: 5, text: 'What is the capital of Canada?', options: ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'], correctIndex: 2 },
  { id: 6, text: 'What is the capital of Turkey?', options: ['Istanbul', 'Ankara', 'Izmir', 'Antalya'], correctIndex: 1 },
  { id: 7, text: 'What is the capital of Egypt?', options: ['Cairo', 'Alexandria', 'Giza', 'Luxor'], correctIndex: 0 },
  { id: 8, text: 'What is the capital of Switzerland?', options: ['Zurich', 'Geneva', 'Bern', 'Basel'], correctIndex: 2 },
  { id: 9, text: 'What is the capital of New Zealand?', options: ['Auckland', 'Wellington', 'Christchurch', 'Queenstown'], correctIndex: 1 },
  { id: 10, text: 'What is the capital of Morocco?', options: ['Casablanca', 'Marrakesh', 'Fez', 'Rabat'], correctIndex: 3 },
  { id: 11, text: 'What is the capital of South Korea?', options: ['Seoul', 'Busan', 'Incheon', 'Daegu'], correctIndex: 0 },
  { id: 12, text: 'What is the capital of Vietnam?', options: ['Ho Chi Minh City', 'Hanoi', 'Da Nang', 'Hue'], correctIndex: 1 },
]
