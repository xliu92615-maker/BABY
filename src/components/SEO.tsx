import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_SEO_MAP, SEO_BASE_URL } from '../data/seoRoutes';

export function SEO() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seoData = ROUTE_SEO_MAP[pathname] || ROUTE_SEO_MAP['/'];
    const canonicalUrl = `${SEO_BASE_URL}${pathname === '/' ? '/' : pathname}`;

    // Update document title
    document.title = seoData.title;

    // Update meta description
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seoData.description);

    // Update canonical link
    let linkCanonical = document.querySelector('link[rel="canonical"]');
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.setAttribute('rel', 'canonical');
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.setAttribute('href', canonicalUrl);

    // Update Open Graph & Twitter tags
    const setMetaProperty = (property: string, content: string) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    const setMetaName = (name: string, content: string) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    setMetaProperty('og:site_name', '國際教育發展團隊');
    setMetaProperty('og:title', seoData.title);
    setMetaProperty('og:description', seoData.description);
    setMetaProperty('og:url', canonicalUrl);

    setMetaName('twitter:title', seoData.title);
    setMetaName('twitter:description', seoData.description);
    setMetaName('twitter:url', canonicalUrl);
  }, [pathname]);

  return null;
}
