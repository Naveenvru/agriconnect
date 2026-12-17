import { useState } from 'react';
import { Sprout } from 'lucide-react';
import { getImageUrl } from '../services/api';

const ProductImage = ({ imageUrl, alt, category, className = 'w-full h-48' }) => {
  const [hasError, setHasError] = useState(false);
  const fullUrl = getImageUrl(imageUrl);

  if (!fullUrl || hasError) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-emerald-50 via-stone-50 to-amber-50 flex flex-col items-center justify-center border-b border-stone-100 select-none`}
      >
        <div className="w-12 h-12 rounded-2xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center mb-2 shadow-inner">
          <Sprout className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-stone-500 tracking-wide">
          {category ? category : 'Fresh Produce'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={fullUrl}
      alt={alt}
      className={`${className} object-cover`}
      onError={() => setHasError(true)}
    />
  );
};

export default ProductImage;

