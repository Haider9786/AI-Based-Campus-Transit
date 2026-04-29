declare module 'expo-router' {
  import * as React from 'react';
  
  export const useRouter: () => {
    push: (path: string) => void;
    replace: (path: string) => void;
    back: () => void;
    forward: () => void;
    canGoBack: () => boolean;
  };
  
  export const router: {
    push: (path: string) => void;
    replace: (path: string) => void;
    back: () => void;
    forward: () => void;
    canGoBack: () => boolean;
  };
  
  export const Stack: React.ComponentType<any> & {
    Screen: React.ComponentType<any>;
  };
  export const Tabs: React.ComponentType<any> & {
    Screen: React.ComponentType<any>;
  };
  
  export interface RouterProps {
    children?: React.ReactNode;
  }
}
