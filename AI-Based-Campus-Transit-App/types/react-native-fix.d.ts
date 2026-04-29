declare module 'react-native' {
  import * as React from 'react';
  
  export interface ViewProps {
    children?: React.ReactNode;
    style?: any;
    [key: string]: any;
  }
  
  export interface TextProps {
    children?: React.ReactNode;
    style?: any;
    [key: string]: any;
  }
  
  export interface TouchableOpacityProps {
    children?: React.ReactNode;
    style?: any;
    onPress?: (event?: any) => void;
    [key: string]: any;
  }
  
  export interface ScrollViewProps {
    children?: React.ReactNode;
    style?: any;
    contentContainerStyle?: any;
    [key: string]: any;
  }
  
  export interface TextInputProps {
    value?: string;
    onChangeText?: (text: string) => void;
    placeholder?: string;
    style?: any;
    secureTextEntry?: boolean;
    keyboardType?: string;
    [key: string]: any;
  }
  
  export interface ActivityIndicatorProps {
    size?: 'small' | 'large';
    color?: string;
    style?: any;
    [key: string]: any;
  }
  
  export interface ToastAndroidProps {
    visible?: boolean;
    message?: string;
    duration?: number;
    show?: (message: string, duration?: number) => void;
    SHORT?: number;
    [key: string]: any;
  }
  
  export const View: React.ComponentType<ViewProps>;
  export const Text: React.ComponentType<TextProps>;
  export const TouchableOpacity: React.ComponentType<TouchableOpacityProps>;
  export const ScrollView: React.ComponentType<ScrollViewProps>;
  export const TextInput: React.ComponentType<TextInputProps>;
  export const ActivityIndicator: React.ComponentType<ActivityIndicatorProps>;
  export const Modal: React.ComponentType<any>;
  export const Switch: React.ComponentType<any>;
  export const Alert: {
    alert: (title: string, message?: string, buttons?: any[]) => void;
  };
  export class ToastAndroid {
    static show(message: string, duration?: number): void;
    static SHORT: number;
    static LONG: number;
  }
  export const StyleSheet: {
    create: (styles: any) => any;
    flatten: (style: any) => any;
    absoluteFill: any;
  };
  
  // Additional React Native exports
  export type ImageResizeMode = 'cover' | 'contain' | 'stretch' | 'repeat' | 'center' | 'none';
  export type PlatformOSType = 'ios' | 'android' | 'windows' | 'macos' | 'web';
  export type ColorSchemeName = 'light' | 'dark' | null;
  export type ColorValue = string;
  export type ProcessedColorValue = number | { r: number; g: number; b: number; a: number };
  export type ErrorHandlerCallback = (error: Error, isFatal?: boolean) => void;
  export type StyleProp<T> = T;
  export type ViewStyle = any;
  export type ImageStyle = any;
  export type NativeSyntheticEvent<T> = {
    nativeEvent: T;
  };
  
  export const NativeEventEmitter: any;
  export const Platform: {
    OS: PlatformOSType;
    select: (specifics: any) => any;
    Version: string | number;
  };
  export const TurboModuleRegistry: any;
  export const TurboModule: any;
  export const Appearance: {
    getColorScheme: () => ColorSchemeName;
    addChangeListener: (listener: any) => void;
    removeChangeListener: (listener: any) => void;
  };
  export const StatusBar: React.ComponentType<any> & {
    setBarStyle: (style: string, animated?: boolean) => void;
    setHidden: (hidden: boolean, animation?: string) => void;
    setBackgroundColor: (color: string, animated?: boolean) => void;
    setNetworkActivityIndicatorVisible: (visible: boolean) => void;
    setTranslucent: (translucent: boolean) => void;
  };
  export const useColorScheme: () => ColorSchemeName;
  export const processColor: (color: string) => ProcessedColorValue | null;
  export const DeviceEventEmitter: any;
  export const AppRegistry: {
    registerComponent: (appKey: string, component: any) => void;
    runApplication: (appKey: string, appParameters: any) => void;
  };
  export const PixelRatio: {
    get: () => number;
    getFontScale: () => number;
    getPixelSizeForLayoutSize: (layoutSize: number) => number;
    roundToNearestPixel: (layoutSize: number) => number;
  };
  export const NativeModules: any;
  export const LogBox: {
    ignoreLogs: (logs: (string | RegExp)[]) => void;
    ignoreWarnings: (warnings: (string | RegExp)[]) => void;
  };
}
