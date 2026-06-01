# 🎮 TETRIS - Classic Block Stacking Game

A fully functional, modern implementation of the classic Tetris game built with pure HTML5, CSS3, and JavaScript. Enjoy colorful, smooth gameplay with a beautiful UI and all the classic mechanics you love.

## 🎯 Features

### Core Gameplay
- **All 7 Tetris Pieces**: I, O, T, L, J, S, Z pieces with authentic rotation mechanics
- **Line Clearing System**: Clear horizontal lines to earn points and advance levels
- **Progressive Difficulty**: Game speed increases with each level (every 10 lines cleared)
- **Smooth Controls**: Responsive keyboard controls with smooth piece movement
- **Collision Detection**: Accurate physics with grid-based collision system

### Game Mechanics
- **Piece Rotation**: Rotate pieces with ↑ key
- **Hard Drop**: Instantly drop pieces with Space bar
- **Soft Drop**: Accelerated dropping with ↓ key
- **Next Piece Preview**: See what piece is coming next
- **Score Tracking**: Points based on lines cleared and difficulty level
- **Game Over Detection**: Automatic detection when pieces reach the top

### Visual Design
- **Beautiful UI**: Modern, dark theme with vibrant neon colors
- **Piece Preview Canvas**: Dedicated canvas showing next incoming piece
- **Real-time Stats**: Live score, level, and lines display
- **Game Over Overlay**: Elegant overlay showing final score
- **Responsive Design**: Playable on different screen sizes
- **Visual Feedback**: Highlights, shadows, and smooth animations

### UI Elements
- **Title & Branding**: Eye-catching Tetris title with gradient effects
- **Score Display**: Real-time score updates
- **Level Indicator**: Shows current difficulty level
- **Lines Cleared**: Track progress toward next level
- **Game Stats**: Pieces placed and total play time
- **Control Instructions**: Built-in help for keyboard controls
- **Piece Type Guide**: Visual reference for all 7 piece types

## 🕹️ How to Play

### Controls
| Key | Action |
|-----|--------|
| ← / → | Move piece left/right |
| ↓ | Soft drop (faster falling) |
| ↑ | Rotate piece |
| Space | Hard drop (instant drop) |
| START | Begin a new game |
| PAUSE | Pause/resume gameplay |
| RESET | Clear board and start over |

### Scoring System
- **Single Line**: 100 × Level points
- **Double Line**: 300 × Level points
- **Triple Line**: 500 × Level points
- **Tetris (4 Lines)**: 800 × Level points

### Objective
1. Arrange falling pieces to complete horizontal lines
2. Complete lines to earn points and clear them from the board
3. Survive as long as possible without stacking to the top
4. Reach higher levels for increased difficulty and points
5. Try to beat your high score!

## 🎨 Color Scheme

The game features a pleasant, modern color palette with vibrant pieces:

| Piece | Color | Type |
|-------|-------|------|
| I | Red (#FF6B6B) | Straight line |
| O | Teal (#4ECDC4) | Square |
| T | Light Teal (#95E1D3) | T-shaped |
| L | Orange (#FFB347) | L-shaped |
| J | Mint (#98D8C8) | Reverse L-shaped |
| S | Yellow (#F7DC6F) | S-shaped |
| Z | Purple (#BB8FCE) | Z-shaped |

Main color scheme:
- **Background**: Deep navy blue with gradient
- **Primary Accent**: Cyan/Teal for highlights
- **Secondary Accents**: Orange, yellow, and purple
- **Text**: Light gray and white for readability

## 📦 File Structure

```
tetris/
├── index.html      # Main game HTML structure
├── style.css       # Complete styling and responsive design
├── game.js         # Game logic, mechanics, and rendering
└── README.md       # This file
```

## 🚀 Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- No additional dependencies or server required

### Installation
1. Clone or download this repository
2. Open `index.html` in your web browser
3. Click "START" to begin playing

### Direct File Access
Simply open the `index.html` file in any modern web browser. No build process or dependencies needed!

## 🎮 Game States

### Menu/Idle State
- All controls ready
- No active game
- Can click START to begin

### Playing State
- Piece actively falling
- Can move, rotate, and manipulate pieces
- Score, level, and time actively updating
- PAUSE button enabled

### Paused State
- Current piece frozen in place
- Game loop stopped
- Button changes to RESUME
- All stats frozen

### Game Over State
- Pieces reached the top
- Game loop stopped
- Final score displayed
- Can click "PLAY AGAIN" or "RESET"

## 💾 Game Mechanics Detail

### Piece Spawning
- New pieces spawn at the top center of the board
- Initial spawn will cause game over if it collides with existing blocks

### Rotation System
- Each piece can rotate up to 4 times
- O piece (square) has only 1 rotation state
- I piece alternates between 2 states
- Rotation is blocked if it would cause a collision

### Line Clearing
- Lines are cleared when completely filled
- All blocks above cleared lines fall down
- Points awarded based on lines cleared and current level
- Progress toward next level with each line cleared

### Difficulty Progression
- Game speed increases every 10 lines cleared
- Drop speed increases with level
- Points multiplier increases with level

### Visual Enhancements
- 3D effect on blocks with highlights and shadows
- Smooth grid lines in the game area
- Glowing effect on next piece preview
- Color-coded UI elements for quick visual reference

## 🎯 Tips & Strategies

1. **Plan Ahead**: Watch the next piece preview to plan your moves
2. **Build Gaps**: Leave strategic gaps for I-pieces to complete multiple lines
3. **Stay Low**: Keep your piece stack as low as possible
4. **Clear Efficiently**: Four-line clears (Tetris) give the most points
5. **Use Hard Drop**: Space bar drops instantly for better time management
6. **Rotate Early**: Rotate pieces before they reach obstacles

## 🔧 Technical Details

### Technologies Used
- **HTML5**: Canvas API for game rendering
- **CSS3**: Gradient effects, animations, responsive design
- **JavaScript (Vanilla)**: No frameworks or libraries required

### Canvas Rendering
- Main game board: 300×600px canvas at 30px blocks
- Next piece preview: 120×120px canvas for upcoming piece
- Real-time rendering with 60fps target

### Game Loop
- Drop interval based on level (100-600ms)
- Real-time timer for play duration
- Keyboard event handling for all controls
- Collision detection on every move

## 📱 Responsive Design

The game adapts to different screen sizes:
- **Large Screens (1400px+)**: Full 3-panel layout
- **Medium Screens (1100px)**: Wrapped panels below game
- **Tablet (768px+)**: Optimized touch-friendly spacing
- **Mobile**: Single column layout with full-width game

## 🐛 Known Limitations

- No mobile touch controls (keyboard/pointer events only)
- No sound effects or background music
- No persistent high score saving (resets on page refresh)
- No multiplayer or online features

## 🚀 Future Enhancements

Potential improvements for future versions:
- [ ] Touch/mobile controls
- [ ] Sound effects and background music
- [ ] Persistent high score using localStorage
- [ ] Ghost piece preview
- [ ] Pause menu with settings
- [ ] Different game modes (Survival, Time Attack, Zen)
- [ ] Achievements and statistics tracking
- [ ] Particle effects for line clears
- [ ] Customizable theme/colors
- [ ] Accessibility improvements (screen reader support)

## 📄 License

This project is free to use and modify. Enjoy!

## 🎓 Educational Value

This Tetris implementation is great for learning:
- Canvas API and 2D graphics rendering
- Game loop design and timing
- Collision detection algorithms
- State management in games
- Event-driven programming
- CSS animations and responsive design
- Grid-based game logic

## 🎉 Enjoy!

Have fun playing Tetris! Try to beat your high score and master the game with strategic thinking and quick reflexes.

**Best of luck, and may the pieces fall in your favor!**

---

*Created with ❤️ using vanilla HTML5, CSS3, and JavaScript*

