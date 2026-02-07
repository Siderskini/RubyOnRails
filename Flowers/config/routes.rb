Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  root "home#index"

  namespace :api do
    post "populate", to: "flowers#populate"
    get "flowers_by_color_species", to: "flowers#by_color_species"
    get "parent_probas", to: "flowers#parent_probas"
    get "flowers", to: "flowers#index"
    get "child", to: "breeding#child"
  end
end
