/** Ponto de entrada: vai para a Home se houver sessão salva; senão, para o Login. */
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Loading } from '../components/ui';

export default function Index() {
  const { ready, session } = useAuth();
  if (!ready) return <Loading />;
  return <Redirect href={session ? '/home' : '/login'} />;
}
