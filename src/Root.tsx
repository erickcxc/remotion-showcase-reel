import { Composition } from "remotion";
import { ProductFlow, PRODUCT_FLOW_FRAMES } from "./flow/ProductFlow";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ProductFlow"
      component={ProductFlow}
      durationInFrames={PRODUCT_FLOW_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
