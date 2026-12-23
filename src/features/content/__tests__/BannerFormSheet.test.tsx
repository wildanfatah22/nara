import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import { BannerFormSheet } from '@/features/content/components/BannerFormSheet';
import { EMPTY_BANNER_FORM } from '@/features/content/utils/remoteContent';

jest.mock('@/components', () => jest.requireActual('@/features/transfer/__tests__/componentsMock'));

async function renderForm(props: Partial<Parameters<typeof BannerFormSheet>[0]> = {}) {
  const onSubmit = jest.fn();
  await render(
    <BannerFormSheet
      visible
      initialValues={null}
      isSaving={false}
      errors={{}}
      onSubmit={onSubmit}
      onClose={jest.fn()}
      {...props}
    />
  );
  return { onSubmit };
}

describe('BannerFormSheet (Firestore CRUD)', () => {
  let user: ReturnType<typeof userEvent.setup>;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it('adds a new banner with what the admin typed', async () => {
    const { onSubmit } = await renderForm();
    expect(screen.getByText('Tambah banner')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Judul'), 'Promo Akhir Tahun');
    await user.type(screen.getByLabelText('Periode'), '1-31 Des');
    await user.press(screen.getByRole('button', { name: 'Simpan banner' }));

    expect(onSubmit).toHaveBeenCalledWith({
      ...EMPTY_BANNER_FORM,
      title: 'Promo Akhir Tahun',
      periodLabel: '1-31 Des',
    });
  });

  it('opens an existing banner for editing with its values', async () => {
    const existing = { ...EMPTY_BANNER_FORM, title: 'Cashback QRIS', order: '2' };
    const { onSubmit } = await renderForm({ initialValues: existing });
    expect(screen.getByText('Ubah banner')).toBeOnTheScreen();
    expect(screen.getByLabelText('Judul').props.value).toBe('Cashback QRIS');

    await user.press(screen.getByRole('button', { name: 'Simpan banner' }));
    expect(onSubmit).toHaveBeenCalledWith(existing);
  });

  it('shows validation errors from the parent next to each field', async () => {
    await renderForm({ errors: { title: 'Judul wajib diisi.', bgColor: 'Pakai format #RRGGBB.' } });
    expect(screen.getByText('Judul wajib diisi.')).toBeOnTheScreen();
    expect(screen.getByText('Pakai format #RRGGBB.')).toBeOnTheScreen();
  });

  it('locks the form while saving so a banner is not written twice', async () => {
    const { onSubmit } = await renderForm({ isSaving: true });
    const save = screen.getByRole('button', { name: 'Menyimpan…' });
    expect(save).toBeDisabled();
    await user.press(save);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
