import { render, screen } from '@testing-library/react-native';
import App from './App';

it('renders the title', async () => {
  await render(<App />);
  expect(screen.getByText('Tapdeck')).toBeTruthy();
});