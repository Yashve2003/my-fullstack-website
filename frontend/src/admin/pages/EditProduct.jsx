
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    price: "",
    discountPercentage: "0",
    description: "",
    category: "",
    stock: "",
    image: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // GET EXISTING PRODUCT DETAILS
  useEffect(() => {
    fetch(`https://my-fullstack-website-039q.onrender.com/api/products/${id}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Product not found");
        }
        return response.json();
      })
      .then((data) => {
        setFormData({
          name: data.name || "",
          price: data.price ?? "",
          discountPercentage: data.discountPercentage ?? 0,
          description: data.description || "",
          category: data.category || "",
          stock: data.stock ?? 0,
          image: data.image || ""
        });

        setLoading(false);
      })
      .catch((error) => {
        setMessage(error.message);
        setLoading(false);
      });
  }, [id]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const price = Number(formData.price);
    const discount = Number(formData.discountPercentage);

    if (!Number.isFinite(price) || price < 0) {
      setMessage("Please enter a valid product price.");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > 100
    ) {
      setMessage("Discount must be between 0 and 100.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://my-fullstack-website-039q.onrender.com/api/products/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...formData,
            price,
            discountPercentage: discount,
            stock: Number(formData.stock)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed");
      }

      setMessage("Product updated successfully!");

      setTimeout(() => {
        navigate("/admin/products");
      }, 1000);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  const discountedPrice = (
    Number(formData.price || 0) *
    (1 - Number(formData.discountPercentage || 0) / 100)
  ).toFixed(2);

  if (loading) {
    return <p>Loading product...</p>;
  }

  return (
    <div className="add-product-page">
      <div className="page-heading">
        <h1>Edit Product</h1>
        <p>Update your product information.</p>
      </div>

      <form className="product-form" onSubmit={handleSubmit}>

        <div className="form-group">
          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Price (₹)</label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              min="0"
              step="0.01"
              required
            />
          </div>

          <div className="form-group">
            <label>Stock</label>
            <input
              type="number"
              name="stock"
              value={formData.stock}
              onChange={handleChange}
              min="0"
              step="1"
              required
            />
          </div>
        </div>

        {/* PRODUCT DISCOUNT */}
        <div className="form-group">
          <label>Product Discount (%)</label>

          <input
            type="number"
            name="discountPercentage"
            value={formData.discountPercentage}
            onChange={handleChange}
            min="0"
            max="100"
            step="1"
            required
          />

          <small>
            Enter 0 to remove the discount. Maximum discount is 100%.
          </small>

          {Number(formData.price) > 0 &&
            Number(formData.discountPercentage) > 0 && (
              <div className="product-discount-preview">
                <p>
                  Original Price: ₹
                  {Number(formData.price).toLocaleString("en-IN")}
                </p>

                <p>
                  Discount: {formData.discountPercentage}% OFF
                </p>

                <strong>
                  Sale Price: ₹
                  {Number(discountedPrice).toLocaleString("en-IN")}
                </strong>
              </div>
            )}
        </div>

        <div className="form-group">
          <label>Category</label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="4"
            required
          />
        </div>

        <div className="form-group">
          <label>Image URL</label>
          <input
            type="url"
            name="image"
            value={formData.image}
            onChange={handleChange}
          />
        </div>

        {message && <p className="form-message">{message}</p>}

        <button
          className="save-product-button"
          type="submit"
          disabled={saving}
        >
          {saving ? "Updating..." : "Update Product"}
        </button>

      </form>
    </div>
  );
}

export default EditProduct;
