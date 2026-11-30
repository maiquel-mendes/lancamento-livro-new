export const useSession = () => ({
  data: null,
  status: 'unauthenticated',
});

export const signIn = jest.fn();
export const signOut = jest.fn();
export const SessionProvider = ({ children }) => children;
