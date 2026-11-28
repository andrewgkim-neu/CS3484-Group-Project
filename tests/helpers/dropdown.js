// Helpers for the custom <Dropdown> (src/components/Form/Dropdown.jsx).
// It isn't a native <select>, so use these instead of userEvent.selectOptions.

import { screen } from '@testing-library/react'

/** Open the dropdown labelled `label` and click the option named `option`. */
export async function chooseOption(user, label, option) {
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(await screen.findByRole('option', { name: option }))
}

/** The dropdown labelled `label` (its text content is the chosen option). */
export function dropdown(label) {
  return screen.getByRole('combobox', { name: label })
}
