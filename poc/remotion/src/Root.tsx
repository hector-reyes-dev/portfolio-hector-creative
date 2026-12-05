import {Composition} from 'remotion';
import {TitleCard, calculateTitleCardMetadata} from './TitleCard';
import {FPS, HEIGHT, WIDTH, defaultTitleCardProps, titleCardSchema} from './schema';

export const Root = () => (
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
);
