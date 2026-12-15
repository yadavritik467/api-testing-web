import { AiOutlineLoading3Quarters } from 'react-icons/ai'

const Loader = ({
  className = 'text-white text-3xl',
}: {
  className?: string
}) => {
  return <AiOutlineLoading3Quarters className={`animate-spin ${className}`} />
}

export default Loader
