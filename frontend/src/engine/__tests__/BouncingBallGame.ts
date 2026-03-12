import type { Game, GameMetadata, GameState, InputState } from '../types.ts';

const PADDLE_WIDTH = 40;
const PADDLE_HEIGHT = 6;
const PADDLE_SPEED = 120;
const BALL_SIZE = 4;
const BALL_SPEED = 80;

export class BouncingBallGame implements Game {
  readonly metadata: GameMetadata = {
    id: 0,
    name: 'Bouncing Ball',
    color: '#44aaff',
    tagline: 'Test game',
    controls: 'Left/Right to move paddle',
    maxScore: 999,
    minDurationS: 10,
  };

  private width = 0;
  private height = 0;
  private paddleX = 0;
  private ballX = 0;
  private ballY = 0;
  private ballVx = BALL_SPEED;
  private ballVy = -BALL_SPEED;
  private score = 0;
  private lives = 3;
  private phase: GameState['phase'] = 'TITLE';

  init(_ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.paddleX = (width - PADDLE_WIDTH) / 2;
    this.ballX = width / 2;
    this.ballY = height / 2;
  }

  update(dt: number, input: InputState): void {
    if (this.phase === 'TITLE') {
      if (input.justPressed.has('START')) {
        this.phase = 'PLAYING';
      }
      return;
    }

    if (this.phase !== 'PLAYING') return;

    // Move paddle
    if (input.LEFT) {
      this.paddleX = Math.max(0, this.paddleX - PADDLE_SPEED * dt);
    }
    if (input.RIGHT) {
      this.paddleX = Math.min(this.width - PADDLE_WIDTH, this.paddleX + PADDLE_SPEED * dt);
    }

    // Move ball
    this.ballX += this.ballVx * dt;
    this.ballY += this.ballVy * dt;

    // Wall bounces
    if (this.ballX <= 0 || this.ballX + BALL_SIZE >= this.width) {
      this.ballVx = -this.ballVx;
      this.ballX = Math.max(0, Math.min(this.ballX, this.width - BALL_SIZE));
    }
    if (this.ballY <= 0) {
      this.ballVy = -this.ballVy;
      this.ballY = 0;
    }

    // Paddle bounce
    const paddleTop = this.height - PADDLE_HEIGHT - 10;
    if (
      this.ballVy > 0 &&
      this.ballY + BALL_SIZE >= paddleTop &&
      this.ballX + BALL_SIZE >= this.paddleX &&
      this.ballX <= this.paddleX + PADDLE_WIDTH
    ) {
      this.ballVy = -this.ballVy;
      this.ballY = paddleTop - BALL_SIZE;
      this.score += 10;
    }

    // Ball falls off bottom
    if (this.ballY > this.height) {
      this.lives--;
      if (this.lives <= 0) {
        this.phase = 'GAME_OVER';
      } else {
        this.ballX = this.width / 2;
        this.ballY = this.height / 2;
        this.ballVy = -BALL_SPEED;
      }
    }

    // Win condition
    if (this.score >= 100) {
      this.phase = 'COMPLETE';
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Paddle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(
      Math.round(this.paddleX),
      this.height - PADDLE_HEIGHT - 10,
      PADDLE_WIDTH,
      PADDLE_HEIGHT,
    );

    // Ball
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(
      Math.round(this.ballX),
      Math.round(this.ballY),
      BALL_SIZE,
      BALL_SIZE,
    );

    // Score
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText(`SCORE: ${this.score}  LIVES: ${this.lives}`, 4, 12);
  }

  reset(): void {
    this.paddleX = (this.width - PADDLE_WIDTH) / 2;
    this.ballX = this.width / 2;
    this.ballY = this.height / 2;
    this.ballVx = BALL_SPEED;
    this.ballVy = -BALL_SPEED;
    this.score = 0;
    this.lives = 3;
    this.phase = 'TITLE';
  }

  getState(): GameState {
    return {
      score: this.score,
      level: 1,
      lives: this.lives,
      phase: this.phase,
    };
  }

  destroy(): void {
    // No resources to release
  }
}
