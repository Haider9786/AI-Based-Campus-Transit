declare module 'react-native' {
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
    onPress?: () => void;
    [key: string]: any;
  }
  
  export interface ScrollViewProps {
    children?: React.ReactNode;
    style?: any;
    contentContainerStyle?: any;
    [key: string]: any;
  }
  
  export const View: React.ComponentType<ViewProps>;
  export const Text: React.ComponentType<TextProps>;
  export const TouchableOpacity: React.ComponentType<TouchableOpacityProps>;
  export const ScrollView: React.ComponentType<ScrollViewProps>;
  export const StyleSheet: {
    create: (styles: any) => any;
  };
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      view: React.DetailedHTMLProps<any, any>;
      text: React.DetailedHTMLProps<any, any>;
      touchableOpacity: React.DetailedHTMLProps<any, any>;
      scrollView: React.DetailedHTMLProps<any, any>;
    }
  }
}

export {};
