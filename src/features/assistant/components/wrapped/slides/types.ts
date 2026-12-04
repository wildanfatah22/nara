import type { WondrWrappedData } from '@/services/api/types';
import type { StoryBeat } from '../../../utils/wrappedPresentation';
import type { WrappedSlideTheme } from '../wrappedTheme';

/** Props every Wrapped story slide receives from the frame. */
export interface WrappedSlideProps {
  data: WondrWrappedData;
  beat: StoryBeat;
  theme: WrappedSlideTheme;
}
