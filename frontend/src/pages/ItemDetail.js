import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import './ItemDetail.css';

function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    const fetchItem = async () => {
      try {
        const response = await fetch(`/api/items/${id}`);
        
        if (!response.ok) {
          throw new Error('Item not found');
        }

        const data = await response.json();
        
        // Only update state if component is still mounted
        if (active) {
          setItem(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchItem();

    // Cleanup: prevent state updates after unmount
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="item-detail error-state">
        <p className="error-message">❌ Error: {error}</p>
        <Link to="/" className="back-link">← Back to items</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="item-detail loading-state">
        <div className="spinner" />
        <p>Loading...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="item-detail empty-state">
        <p>Item not found</p>
        <Link to="/" className="back-link">← Back to items</Link>
      </div>
    );
  }

  return (
    <div className="item-detail">
      <Link to="/" className="back-link">← Back to items</Link>
      
      <div className="item-card">
        <h1>{item.name}</h1>
        
        <div className="item-info">
          <div className="info-row">
            <span className="label">Category:</span>
            <span className="value">{item.category}</span>
          </div>
          
          <div className="info-row">
            <span className="label">Price:</span>
            <span className="value price">${item.price.toFixed(2)}</span>
          </div>

          {item.id && (
            <div className="info-row">
              <span className="label">ID:</span>
              <span className="value">{item.id}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ItemDetail;