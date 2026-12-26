import { Composition } from "remotion";
import { FPS, HEIGHT, WIDTH } from "./kit/theme";
import { ArchBridge } from "./shorts/real-test/ArchBridge";
import { AngleTest, ANGLE_TEST_END } from "./AngleTest";
import { CaptionTest } from "./CaptionTest";
import { DissolveTest } from "./DissolveTest";
import { PropsTest } from "./PropsTest";
import { PropsTest2 } from "./PropsTest2";
import { PropsTest3 } from "./PropsTest3";
import { PropsTest4 } from "./PropsTest4";
import { PropsTest5 } from "./PropsTest5";
import { PropsTest6 } from "./PropsTest6";
import { FarmPropsTest } from "./FarmPropsTest";
import { MarketPropsTest } from "./MarketPropsTest";
import { TestScene } from "./TestScene";
import { CastTest } from "./CastTest";
import { END as END_sb, Short as Short_sb } from "./shorts/shade-balls/Short";
import { PreviewSheet, sheetSize, type SheetProps } from "./PreviewSheet";
import { ActTest } from "./ActTest";
import { PropTest } from "./PropTest";
import { FaceTest } from "./FaceTest";
import { MotionTest } from "./MotionTest";
import { RigTest } from "./RigTest";
import { BoilerTest } from "./shorts/style-test/BoilerTest";
import { END as END_wt, Short as Short_wt } from "./shorts/water-tower/Short";
import { END as END_cl, Short as Short_cl } from "./shorts/canal-lock/Short";
import { END as END_wm, Short as Short_wm } from "./shorts/windmill/Short";
import { END as END_arch, Short as Short_arch } from "./shorts/arch-bridge/Short";

export const Root: React.FC = () => (
  <>
    <Composition id="AngleTest" component={AngleTest} durationInFrames={ANGLE_TEST_END} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="TestScene" component={TestScene} durationInFrames={150} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PreviewSheet" component={PreviewSheet} defaultProps={{ files: [], labels: [], cols: 4, w: 360, h: 640 } as SheetProps} calculateMetadata={({ props }) => ({ ...sheetSize(props as SheetProps) })} durationInFrames={1} fps={FPS} width={400} height={400} />
    <Composition id="CastTest" component={CastTest} defaultProps={{ set: "indonesia", rich: false, place: "museum" }} durationInFrames={30} fps={FPS} width={1600} height={800} />
    <Composition id="ActTest" component={ActTest} defaultProps={{ close: false }} durationInFrames={90} fps={FPS} width={1600} height={800} />
    <Composition id="PropTest" component={PropTest} defaultProps={{ srcs: [] as string[] }} durationInFrames={30} fps={FPS} width={1400} height={800} />
    <Composition id="FaceTest" component={FaceTest} defaultProps={{ faces: "smile", who: "adult", rich: false }} durationInFrames={30} fps={FPS} width={1800} height={700} />
    <Composition id="MotionTest" component={MotionTest} durationInFrames={90} fps={FPS} width={1600} height={800} />
    <Composition id="RigTest" component={RigTest} defaultProps={{ bones: true }} durationInFrames={60} fps={FPS} width={1600} height={1000} />
    <Composition id="PropsTest" component={PropsTest} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PropsTest2" component={PropsTest2} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PropsTest3" component={PropsTest3} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PropsTest4" component={PropsTest4} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PropsTest5" component={PropsTest5} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="PropsTest6" component={PropsTest6} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="FarmPropsTest" component={FarmPropsTest} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="MarketPropsTest" component={MarketPropsTest} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="DissolveTest" component={DissolveTest} durationInFrames={135} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="StyleTest-boiler" component={BoilerTest} durationInFrames={150} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="RealTest-arch" component={ArchBridge} durationInFrames={150} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="CaptionTest" component={CaptionTest} durationInFrames={150} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Short-shade-balls" component={Short_sb} durationInFrames={END_sb} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Short-arch-bridge" component={Short_arch} durationInFrames={END_arch} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Short-water-tower" component={Short_wt} durationInFrames={END_wt} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Short-canal-lock" component={Short_cl} durationInFrames={END_cl} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Short-windmill" component={Short_wm} durationInFrames={END_wm} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
