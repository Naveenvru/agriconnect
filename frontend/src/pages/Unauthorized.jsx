import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Layout from '../components/Layout';

const Unauthorized = () => {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-5">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-stone-900 mb-2">
          Access Restricted
        </h1>
        <p className="text-stone-600 mb-7 max-w-md text-sm leading-relaxed">
          You don&apos;t have permission to view this dashboard with your current
          account role.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </Layout>
  );
};

export default Unauthorized;
