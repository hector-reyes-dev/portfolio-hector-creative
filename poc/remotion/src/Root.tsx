import {Composition} from 'remotion';
import {PortfolioPromo, calculatePortfolioPromoMetadata} from './portfolio-promo/PortfolioPromo';
import {
  PROMO_DEFAULT_SECONDS,
  PROMO_FPS,
  PROMO_HEIGHT,
  PROMO_WIDTH,
  defaultPortfolioPromoProps,
  portfolioPromoSchema
} from './portfolio-promo/schema';
import {TitleCard, calculateTitleCardMetadata} from './TitleCard';
import {FPS, HEIGHT, WIDTH, defaultTitleCardProps, titleCardSchema} from './schema';

export const Root = () => (
  <>
    <Composition
      id="TitleCard"
      component={TitleCard}
      schema={titleCardSchema}
      defaultProps={defaultTitleCardProps}
      calculateMetadata={calculateTitleCardMetadata}
      durationInFrames={FPS * defaultTitleCardProps.durationInSeconds}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="PortfolioPromo"
      component={PortfolioPromo}
      schema={portfolioPromoSchema}
      defaultProps={defaultPortfolioPromoProps}
      calculateMetadata={calculatePortfolioPromoMetadata}
      durationInFrames={PROMO_FPS * PROMO_DEFAULT_SECONDS}
      fps={PROMO_FPS}
      width={PROMO_WIDTH}
      height={PROMO_HEIGHT}
    />
  </>
);
