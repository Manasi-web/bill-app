import { Image, type ImageStyle, type StyleProp, View, type ViewStyle } from 'react-native';

const mark = require('../../assets/logo-mark.png');
const full = require('../../assets/logo-full.png');

type BrandLogoProps = {
  variant?: 'mark' | 'full';
  height?: number;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

export function BrandLogo({ variant = 'full', height = 36, style, imageStyle }: BrandLogoProps) {
  const source = variant === 'mark' ? mark : full;
  const aspect = variant === 'mark' ? 826 / 370 : 906 / 152;
  const width = Math.round(height * aspect);

  return (
    <View style={style}>
      <Image
        source={source}
        accessibilityLabel="Siddhi Vinayak"
        resizeMode="contain"
        style={[{ width, height }, imageStyle]}
      />
    </View>
  );
}
