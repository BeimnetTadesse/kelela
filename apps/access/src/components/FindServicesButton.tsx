import { useNavigate } from 'react-router-dom'
import type { Category } from '../api/services'
import { EMPTY_FILTERS, useServiceFilters } from '../context/ServiceFilters'
import { useT } from '../i18n/LanguageContext'

// Opens the directory pre-filtered. The choice travels in memory (context), never in the URL, so
// the browser history does not record which kind of help she looked for (FR-03).
export default function FindServicesButton({ category }: { category: Category }) {
  const { t } = useT()
  const { setFilters } = useServiceFilters()
  const navigate = useNavigate()
  return (
    <button
      type="button"
      className="min-h-11 rounded-full border border-teal-800 bg-white px-3 text-sm text-teal-900 hover:bg-teal-50"
      onClick={() => {
        setFilters({ ...EMPTY_FILTERS, category })
        navigate('/services')
      }}
    >
      {t.categories[category]}
    </button>
  )
}
