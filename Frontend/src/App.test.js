import { fireEvent, render, screen } from '@testing-library/react';
import BtnSecondary from './components/BtnSecondary';

test('Cancel does not submit a surrounding form', () => {
  const submit = jest.fn(event => event.preventDefault());
  const cancel = jest.fn();
  render(<form onSubmit={submit}><BtnSecondary onClick={cancel}>Cancel</BtnSecondary></form>);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(submit).not.toHaveBeenCalled();
});
