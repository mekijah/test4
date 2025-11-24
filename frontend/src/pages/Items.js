import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import './Items.css';

function Items() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({
    total: 0,
    offset: 0,
    limit: 20,
    hasNext: false
  });
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Main fetch function
  const fetchItems = useCallback(async (offset = 0, query = '') => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: pagination.limit,
        offset,
        ...(query && { q: query })
      });

      const response = await fetch(`/api/items?${params}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch items: ${response.statusText}`);
      }

      const data = await response.json();
      setItems(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      setError(err.message);
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [pagination.limit]);

  // Fetch items on mount and when search/pagination changes
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      if (active) {
        await fetchItems(0, debouncedQuery);
      }
    };

    loadData();

    // Cleanup: prevent state updates after unmount
    return () => {
      active = false;
    };
  }, [debouncedQuery, fetchItems]);

  const handleNextPage = () => {
    if (pagination.hasNext) {
      fetchItems(pagination.offset + pagination.limit, debouncedQuery);
    }
  };

  const handlePrevPage = () => {
    if (pagination.offset > 0) {
      fetchItems(Math.max(0, pagination.offset - pagination.limit), debouncedQuery);
    }
  };

  // Virtualized row renderer
  const renderRow = ({ index, style }) => {
    if (!items[index]) return null;
    const item = items[index];
    return (
      <div style={style} className="item-row">
        <Link to={`/items/${item.id}`} className="item-link">
          {item.name}
        </Link>
        <span className="item-meta">{item.category}</span>
        <span className="item-price">${item.price.toFixed(2)}</span>
      </div>
    );
  };

  if (error) {
    return (
      <div className="items-container error-state">
        <p className="error-message">❌ Error: {error}</p>
        <button onClick={() => fetchItems(pagination.offset, debouncedQuery)}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="items-container">
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search items by name or category..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
          aria-label="Search items"
        />
        {searchQuery && (
          <button
            className="clear-button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading items...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>📭 No items found</p>
        </div>
      ) : (
        <>
          <div className="items-header">
            <span className="results-count">
              Showing {pagination.offset + 1}–{Math.min(pagination.offset + items.length, pagination.total)} of {pagination.total} items
            </span>
          </div>

          <div className="items-list">
            {items.map(item => (
              <div key={item.id} className="item-row">
                <Link to={`/items/${item.id}`} className="item-link">
                  {item.name}
                </Link>
                <span className="item-meta">{item.category}</span>
                <span className="item-price">${item.price.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="pagination-controls">
            <button
              onClick={handlePrevPage}
              disabled={pagination.offset === 0}
              className="pagination-button"
            >
              ← Previous
            </button>
            <span className="pagination-info">
              Page {Math.floor(pagination.offset / pagination.limit) + 1}
            </span>
            <button
              onClick={handleNextPage}
              disabled={!pagination.hasNext}
              className="pagination-button"
            >
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Items;