import Icon from './Icon'

interface Props {
  icon: string
  label: string
  onClick?: () => void
  type?: 'button' | 'submit'
  tone?: 'pri' | 'danger'
  disabled?: boolean
}

export default function IconButton({ icon, label, onClick, type = 'button', tone, disabled }: Props) {
  return (
    <button
      type={type}
      className={'ibtn' + (tone ? ' ' + tone : '')}
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon name={icon} />
    </button>
  )
}