
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function AddProduct() {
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

  const [selectedImage, setSelectedImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData(current => ({
      ...current,
      [name]: value
    }));
  }

  function handleImageChange(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      return;
    }

    setSelectedImage(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const discount = Number(formData.discountPercentage);
    const price = Number(formData.price);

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

    setLoading(true);
    setMessage("");

    try {
      let imageUrl = "";

      // STEP 1: Upload image to Cloudinary
      if (selectedImage) {
        const imageData = new FormData();
        imageData.append("image", selectedImage);

        const uploadResponse = await fetch(
          "https://my-fullstack-website-039q.onrender.com/api/upload",
          {
            method: "POST",
            body: imageData
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.message || "Image upload failed"
          );
        }

        imageUrl = uploadResult.imageUrl;
      }

      // STEP 2: Save product in MongoDB
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://my-fullstack-website-039q.onrender.com/api/products",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            ...formData,
            image: imageUrl,
            price,
            stock: Number(formData.stock),
            discountPercentage: discount
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not add product"
        );
      }

      setMessage("Product added successfully!");

      setTimeout(() => {
        navigate("/admin/products");
      }, 1000);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  const discountedPrice = (
    Number(formData.price || 0) *
    (1 - Number(formData.discountPercentage || 0) / 100)
  ).toFixed(2);

  return (
    <div className="add-product-page">
      <div className="page-heading">
        <h1>Add New Product</h1>
        <p>Add a new product to your online store.</p>
      </div>

      <form className="product-form" onSubmit={handleSubmit}>

        <div className="form-group">
          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter product name"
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
              placeholder="Enter original price"
              min="0"
              step="0.01"
              required
            />
          </div>

          <div className="form-group">
            <label>Stock Quantity</label>
            <input
              type="number"
              name="stock"
              value={formData.stock}
              onChange={handleChange}
              placeholder="Enter stock"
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
            placeholder="Enter discount percentage"
            min="0"
            max="100"
            step="1"
            required
          />

          <small>
            Enter 0 for no discount. Maximum discount is 100%.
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
            placeholder="Example: Footwear"
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe your product"
            rows="4"
            required
          />
        </div>

        <div className="form-group">
          <label>Product Image</label>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
          />

          {preview && (
            <div style={{ marginTop: "15px" }}>
              <p>Image Preview:</p>

              <img
                src={preview}
                alt="Product preview"
                style={{
                  width: "180px",
                  height: "180px",
                  objectFit: "cover",
                  borderRadius: "10px"
                }}
              />
            </div>
          )}
        </div>

        {message && (
          <p className="form-message">{message}</p>
        )}

        <button
          type="submit"
          className="save-product-button"
          disabled={loading}
        >
          {loading ? "Uploading and Saving..." : "Save Product"}
        </button>

      </form>
    </div>
  );
}

export default AddProduct;
