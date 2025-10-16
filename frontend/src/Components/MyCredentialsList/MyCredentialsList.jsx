import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../Provider/AuthProvider";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";

const MyCredentialsList = () => {
  const { user } = useContext(AuthContext);
  const [reload, setReload] = useState(true);
  const [loading, setLoading] = useState(false);
  const [savedPasswords, setSavedPasswords] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user?.email) return; // Exit if user not loaded yet
    setLoading(true);
    setError(null);

    const accessToken = localStorage.getItem("access-token");

    fetch(`${import.meta.env.VITE_API_URL}/myCredentials/${user.email}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! Status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setSavedPasswords(data);
      })
      .catch((err) => {
        console.error("Fetch Error:", err);
        setError("Failed to load credentials. Please try again.");
      })
      .finally(() => setLoading(false));
  }, [reload, user]);

  const handleDelete = (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
    }).then((result) => {
      if (!result.isConfirmed) return;

      setLoading(true);
      fetch(`${import.meta.env.VITE_API_URL}/deletePlatformCredentials/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("access-token")}`,
        },
      })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP error! Status: ${res.status}`);
          return res.json();
        })
        .then((data) => {
          if (data.deletedCount > 0) {
            setReload(!reload);
            Swal.fire("Deleted!", "Your saved password has been deleted.", "success");
          } else {
            Swal.fire("Not Found!", "No matching credential found to delete.", "warning");
          }
        })
        .catch((err) => {
          console.error("Delete Error:", err);
          Swal.fire("Error!", "Something went wrong while deleting.", "error");
        })
        .finally(() => setLoading(false));
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600 mt-10">
        <p>{error}</p>
      </div>
    );
  }

  if (savedPasswords.length === 0) {
    return (
      <div className="text-center mt-10">
        <p>No credentials saved yet.</p>
      </div>
    );
  }

  return (
    <div className="p-5">
      <h4 className="mb-4">Here are all your saved passwords</h4>
      {savedPasswords.map((savedPassword) => (
        <div key={savedPassword._id} className="mb-4">
          <ul className="p-4 border-2 border-red-300 rounded-md space-y-1">
            <li>Platform name: {savedPassword.platform_name}</li>
            <li>Platform owner: {savedPassword.platform_owner}</li>
            <li>Platform email: {savedPassword.platform_email}</li>
            <li>Platform password: {savedPassword.platform_password}</li>
          </ul>
          <div className="flex flex-wrap justify-between mt-2">
            <Link to={`/update/${savedPassword._id}`}>
              <button className="btn btn-success">Update</button>
            </Link>
            <button
              onClick={() => handleDelete(savedPassword._id)}
              className="btn btn-error"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MyCredentialsList;
