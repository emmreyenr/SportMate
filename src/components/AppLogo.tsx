import React from 'react';
import {Image, StyleSheet, View} from 'react-native';

interface AppLogoProps {
  width?: number;
  height?: number;
}

const AppLogo: React.FC<AppLogoProps> = ({width = 220, height = 220}) => {
  return (
    <View style={[styles.wrap, {width, height}]}>
      <Image
        source={require('../assets/sportmate-logo.png')}
        style={styles.image}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});

export default AppLogo;
